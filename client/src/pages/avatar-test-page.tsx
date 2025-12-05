import { useRef, useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Volume2, Loader2, MessageSquare, StopCircle } from "lucide-react";

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
    TalkingHead: any;
  }
}

const AVATAR_URL = "https://models.readyplayer.me/64bfa15f0e72c63d7c3934a6.glb?morphTargets=ARKit,Oculus+Visemes";

function TalkingHeadAvatar({ 
  onReady, 
  onSpeakingChange,
  headRef 
}: { 
  onReady: () => void;
  onSpeakingChange: (speaking: boolean) => void;
  headRef: React.MutableRefObject<any>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let head: any = null;
    let mounted = true;

    async function initTalkingHead() {
      if (!containerRef.current) return;

      try {
        const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js");
        
        const { GLTFLoader } = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js");
        const { OrbitControls } = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js");

        if (!mounted) return;

        const container = containerRef.current;
        const width = container.clientWidth;
        const height = container.clientHeight;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x1a1a2e);

        const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);
        camera.position.set(0, 1.6, 1.2);

        const renderer = new THREE.WebGLRenderer({ 
          antialias: true,
          alpha: true,
          powerPreference: "high-performance"
        });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.0;
        container.appendChild(renderer.domElement);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);

        const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
        keyLight.position.set(2, 3, 2);
        scene.add(keyLight);

        const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
        fillLight.position.set(-2, 2, 1);
        scene.add(fillLight);

        const rimLight = new THREE.DirectionalLight(0x4fc3f7, 0.3);
        rimLight.position.set(0, 2, -2);
        scene.add(rimLight);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.set(0, 1.5, 0);
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.minPolarAngle = Math.PI / 3;
        controls.maxPolarAngle = Math.PI / 2;
        controls.update();

        const loader = new GLTFLoader();
        
        const gltf = await new Promise<any>((resolve, reject) => {
          loader.load(
            AVATAR_URL,
            resolve,
            (progress) => {
              console.log("Loading avatar:", (progress.loaded / progress.total * 100).toFixed(0) + "%");
            },
            reject
          );
        });

        if (!mounted) {
          renderer.dispose();
          return;
        }

        const model = gltf.scene;
        model.position.set(0, 0, 0);
        model.scale.set(1, 1, 1);
        scene.add(model);

        let headMesh: any = null;
        let teethMesh: any = null;
        const morphTargets: Record<string, { mesh: any; index: number }> = {};

        model.traverse((child: any) => {
          if (child.isSkinnedMesh) {
            if (child.name === "Wolf3D_Head" || child.name === "Wolf3D_Avatar") {
              headMesh = child;
            }
            if (child.name === "Wolf3D_Teeth") {
              teethMesh = child;
            }
            
            if (child.morphTargetDictionary && child.morphTargetInfluences) {
              Object.entries(child.morphTargetDictionary).forEach(([name, index]) => {
                morphTargets[name] = { mesh: child, index: index as number };
              });
            }
          }
        });

        console.log("Avatar loaded. Morph targets found:", Object.keys(morphTargets).length);

        const visemeMapping: Record<string, string[]> = {
          "sil": ["viseme_sil"],
          "PP": ["viseme_PP"],
          "FF": ["viseme_FF"],
          "TH": ["viseme_TH"],
          "DD": ["viseme_DD"],
          "kk": ["viseme_kk"],
          "CH": ["viseme_CH"],
          "SS": ["viseme_SS"],
          "nn": ["viseme_nn"],
          "RR": ["viseme_RR"],
          "aa": ["viseme_aa"],
          "E": ["viseme_E"],
          "I": ["viseme_I"],
          "O": ["viseme_O"],
          "U": ["viseme_U"],
        };

        const setMorphTarget = (name: string, value: number) => {
          const target = morphTargets[name];
          if (target && target.mesh.morphTargetInfluences) {
            target.mesh.morphTargetInfluences[target.index] = value;
          }
        };

        const lerpMorphTarget = (name: string, targetValue: number, speed: number = 0.15) => {
          const target = morphTargets[name];
          if (target && target.mesh.morphTargetInfluences) {
            const current = target.mesh.morphTargetInfluences[target.index];
            target.mesh.morphTargetInfluences[target.index] = current + (targetValue - current) * speed;
          }
        };

        let currentViseme = "sil";
        let visemeIntensity = 0;
        let isSpeaking = false;
        let blinkTimer = 0;
        let nextBlinkTime = 2000 + Math.random() * 3000;
        let isBlinking = false;
        let lookTimer = 0;
        let lookTarget = { x: 0, y: 0 };
        let breathePhase = 0;

        head = {
          speak: async (text: string) => {
            isSpeaking = true;
            onSpeakingChange(true);
            
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            
            const voices = window.speechSynthesis.getVoices();
            const voice = voices.find(v => 
              v.name.includes('Samantha') || v.name.includes('Google') || v.lang.startsWith('en')
            );
            if (voice) utterance.voice = voice;

            const visemeSequence = ["aa", "E", "O", "I", "U", "PP", "FF", "TH", "SS", "nn"];
            let visemeIndex = 0;
            let visemeInterval: any;

            utterance.onstart = () => {
              visemeInterval = setInterval(() => {
                currentViseme = visemeSequence[visemeIndex % visemeSequence.length];
                visemeIntensity = 0.4 + Math.random() * 0.4;
                visemeIndex++;
              }, 80 + Math.random() * 40);
            };

            utterance.onend = () => {
              clearInterval(visemeInterval);
              currentViseme = "sil";
              visemeIntensity = 0;
              isSpeaking = false;
              onSpeakingChange(false);
            };

            utterance.onerror = () => {
              clearInterval(visemeInterval);
              currentViseme = "sil";
              visemeIntensity = 0;
              isSpeaking = false;
              onSpeakingChange(false);
            };

            window.speechSynthesis.speak(utterance);
          },

          stop: () => {
            window.speechSynthesis.cancel();
            currentViseme = "sil";
            visemeIntensity = 0;
            isSpeaking = false;
            onSpeakingChange(false);
          },

          setExpression: (expression: string, intensity: number = 0.5) => {
            const expressions: Record<string, string[]> = {
              happy: ["mouthSmile", "browInnerUp"],
              sad: ["mouthFrownLeft", "mouthFrownRight", "browDownLeft", "browDownRight"],
              surprised: ["mouthOpen", "browOuterUpLeft", "browOuterUpRight", "eyeWideLeft", "eyeWideRight"],
              angry: ["browDownLeft", "browDownRight", "mouthFrownLeft", "mouthFrownRight"],
              neutral: []
            };
            
            Object.keys(morphTargets).forEach(name => {
              if (!name.startsWith("viseme_") && !name.startsWith("eyeBlink")) {
                lerpMorphTarget(name, 0, 0.1);
              }
            });

            const targets = expressions[expression] || [];
            targets.forEach(target => {
              setMorphTarget(target, intensity);
            });
          }
        };

        headRef.current = head;

        let animationId: number;
        const clock = new THREE.Clock();

        const animate = () => {
          animationId = requestAnimationFrame(animate);
          const delta = clock.getDelta() * 1000;

          Object.keys(morphTargets).forEach(name => {
            if (name.startsWith("viseme_")) {
              const isCurrentViseme = visemeMapping[currentViseme]?.includes(name);
              const targetValue = isCurrentViseme ? visemeIntensity : 0;
              lerpMorphTarget(name, targetValue, 0.25);
            }
          });

          blinkTimer += delta;
          if (!isBlinking && blinkTimer >= nextBlinkTime) {
            isBlinking = true;
            blinkTimer = 0;
          }
          
          if (isBlinking) {
            const blinkProgress = blinkTimer / 150;
            if (blinkProgress < 0.5) {
              const value = blinkProgress * 2;
              setMorphTarget("eyeBlinkLeft", value);
              setMorphTarget("eyeBlinkRight", value);
            } else if (blinkProgress < 1) {
              const value = (1 - blinkProgress) * 2;
              setMorphTarget("eyeBlinkLeft", value);
              setMorphTarget("eyeBlinkRight", value);
            } else {
              setMorphTarget("eyeBlinkLeft", 0);
              setMorphTarget("eyeBlinkRight", 0);
              isBlinking = false;
              nextBlinkTime = 2000 + Math.random() * 4000;
            }
          }

          lookTimer += delta;
          if (lookTimer > 3000 + Math.random() * 2000) {
            lookTarget = {
              x: (Math.random() - 0.5) * 0.3,
              y: (Math.random() - 0.5) * 0.2
            };
            lookTimer = 0;
          }
          lerpMorphTarget("eyeLookOutLeft", Math.max(0, -lookTarget.x) * 0.5, 0.02);
          lerpMorphTarget("eyeLookInLeft", Math.max(0, lookTarget.x) * 0.5, 0.02);
          lerpMorphTarget("eyeLookOutRight", Math.max(0, lookTarget.x) * 0.5, 0.02);
          lerpMorphTarget("eyeLookInRight", Math.max(0, -lookTarget.x) * 0.5, 0.02);
          lerpMorphTarget("eyeLookUpLeft", Math.max(0, lookTarget.y) * 0.3, 0.02);
          lerpMorphTarget("eyeLookUpRight", Math.max(0, lookTarget.y) * 0.3, 0.02);
          lerpMorphTarget("eyeLookDownLeft", Math.max(0, -lookTarget.y) * 0.3, 0.02);
          lerpMorphTarget("eyeLookDownRight", Math.max(0, -lookTarget.y) * 0.3, 0.02);

          breathePhase += delta * 0.002;
          const breathe = Math.sin(breathePhase) * 0.01;
          model.position.y = breathe;

          if (isSpeaking) {
            const headMove = Math.sin(Date.now() * 0.003) * 0.02;
            model.rotation.y = headMove;
            model.rotation.x = Math.sin(Date.now() * 0.002) * 0.01;
          } else {
            model.rotation.y *= 0.95;
            model.rotation.x *= 0.95;
          }

          controls.update();
          renderer.render(scene, camera);
        };

        animate();
        setIsLoading(false);
        onReady();

        const handleResize = () => {
          if (!container) return;
          const w = container.clientWidth;
          const h = container.clientHeight;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };

        window.addEventListener("resize", handleResize);

        return () => {
          mounted = false;
          window.removeEventListener("resize", handleResize);
          cancelAnimationFrame(animationId);
          renderer.dispose();
          controls.dispose();
          if (container.contains(renderer.domElement)) {
            container.removeChild(renderer.domElement);
          }
        };

      } catch (err: any) {
        console.error("TalkingHead init error:", err);
        if (mounted) {
          setLoadError(err.message || "Failed to initialize avatar");
          setIsLoading(false);
        }
      }
    }

    initTalkingHead();

    return () => {
      mounted = false;
    };
  }, [onReady, onSpeakingChange, headRef]);

  if (loadError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 text-red-400">
        <p>Failed to load avatar</p>
        <p className="text-sm text-gray-500 mt-2">{loadError}</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="w-full h-full relative">
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 z-10">
          <Loader2 className="h-10 w-10 animate-spin text-blue-500 mb-3" />
          <p className="text-gray-300">Loading 3D Avatar...</p>
          <p className="text-gray-500 text-sm mt-1">with lip-sync & expressions</p>
        </div>
      )}
    </div>
  );
}

export default function AvatarTestPage() {
  const recognitionRef = useRef<any>(null);
  const headRef = useRef<any>(null);
  
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAvatarReady, setIsAvatarReady] = useState(false);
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
      
      if (headRef.current) {
        headRef.current.speak(data.response);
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
      headRef.current?.stop();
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

  const handleAvatarReady = useCallback(() => {
    setIsAvatarReady(true);
  }, []);

  const handleSpeakingChange = useCallback((speaking: boolean) => {
    setIsSpeaking(speaking);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white p-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-2">3D Avatar Practice Lab</h1>
        <p className="text-gray-400 text-center mb-6">Voice conversation with lip-synced 3D avatar</p>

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
                3D Avatar
                {isAvatarReady && <span className="text-xs text-green-400 ml-2">Ready</span>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                className="relative w-full rounded-lg overflow-hidden bg-gray-900"
                style={{ height: '420px' }}
              >
                <TalkingHeadAvatar 
                  onReady={handleAvatarReady}
                  onSpeakingChange={handleSpeakingChange}
                  headRef={headRef}
                />
              </div>

              <div className="mt-4 flex flex-col items-center gap-3">
                <div className="flex gap-2">
                  <Button
                    size="lg"
                    variant={isListening ? "destructive" : "default"}
                    onClick={toggleListening}
                    disabled={isProcessing || !speechSupported || !isAvatarReady}
                    className={`min-w-[130px] ${isListening ? 'animate-pulse' : ''}`}
                    data-testid="button-speak"
                  >
                    {isListening ? <><MicOff className="h-5 w-5 mr-2"/>Stop</> : <><Mic className="h-5 w-5 mr-2"/>Speak</>}
                  </Button>
                  
                  {isSpeaking && (
                    <Button 
                      size="lg" 
                      variant="outline" 
                      onClick={() => headRef.current?.stop()}
                      data-testid="button-stop-speaking"
                    >
                      <StopCircle className="h-5 w-5" />
                    </Button>
                  )}
                </div>

                {transcript && (
                  <div className="w-full bg-gray-700/50 rounded-lg p-3 border border-gray-600">
                    <p className="text-sm text-gray-400">You:</p>
                    <p className="text-white" data-testid="text-transcript">{transcript}</p>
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
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    onClick={() => setConversation([])} 
                    className="text-gray-400 text-xs"
                    data-testid="button-clear-conversation"
                  >
                    Clear
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[420px] overflow-y-auto space-y-3 pr-2">
                {conversation.length === 0 ? (
                  <div className="text-gray-500 text-center py-12">
                    <Mic className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>Click "Speak" to start practicing</p>
                    <p className="text-sm mt-2 text-gray-600">Try: "I need to give constructive feedback"</p>
                  </div>
                ) : (
                  conversation.map((msg, idx) => (
                    <div 
                      key={idx} 
                      className={`p-3 rounded-lg ${msg.role === "user" ? "bg-blue-600/20 border border-blue-500/30 ml-6" : "bg-gray-700/70 mr-6"}`}
                      data-testid={`message-${msg.role}-${idx}`}
                    >
                      <p className="text-xs text-gray-400 mb-1">{msg.role === "user" ? "You" : "AI Partner"}</p>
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
