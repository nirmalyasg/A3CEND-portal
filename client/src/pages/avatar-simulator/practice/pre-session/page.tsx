import { useEffect, useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { useAvatarSession } from "@/contexts/AvatarSessionContext";
import { 
  Loader2, 
  CheckCircle2, 
  Sparkles, 
  ChevronLeft, 
  Target, 
  User, 
  MessageSquare, 
  Lightbulb,
  Play,
  Settings2,
  AlertCircle
} from "lucide-react";

interface Scenario {
  id: string;
  name: string;
  description: string;
  context: string;
  difficulty: string;
  avatarRole?: string;
  instructions?: string;
}

export default function PreSessionPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const scenarioId = searchParams.get("scenarioId");
  const avatarId = searchParams.get("avatarId");
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [loading, setLoading] = useState(true);
  const [selection, setSelection] = useState<string>(
    "/avatar/practice/session",
  );

  const [selectedPersona, setSelectedPersona] = useState<string | null>(
    searchParams.get("persona") || null,
  );
  const [selectedTone, setSelectedTone] = useState<string | null>(
    searchParams.get("tone") || null,
  );

  const avatarSession = useAvatarSession();
  
  async function fetchPersonas(): Promise<string[]> {
    const res = await fetch("/api/avatar/personas");
    const result = await res.json();
    if (!res.ok) throw new Error(result?.error || "Failed to fetch personas");
    if (!result.data) throw new Error("No personas found");
    if (Array.isArray(result.data)) {
      return result.data.map((p: any) => p.persona);
    }
    return result.data;
  }
  
  const { data: personas = [], isLoading: personasLoading } = useQuery({
    queryKey: ["personas"],
    queryFn: fetchPersonas,
  });
  
  async function fetchTones(): Promise<string[]> {
    const res = await fetch("/api/avatar/tones");
    const result = await res.json();
    if (!res.ok) throw new Error(result?.error || "Failed to fetch tones");
    if (!result.data) throw new Error("No tones found");
    if (Array.isArray(result.data)) {
      return result.data.map((t: any) => t.tone);
    }
    return result.data;
  }
  
  const { data: tones = [], isLoading: tonesLoading } = useQuery({
    queryKey: ["tones"],
    queryFn: fetchTones,
  });
  
  useEffect(() => {
    const fetchScenario = async () => {
      try {
        const response = await fetch(
          `/api/avatar/get-scenarios?scenarioId=${scenarioId}`,
        );
        const data = await response.json();
        if (data.scenarios && data.scenarios.length > 0) {
          setScenario(data.scenarios[0]);
        }
      } catch (error) {
        console.error("Error fetching scenario:", error);
      } finally {
        setLoading(false);
      }
    };

    if (scenarioId) {
      fetchScenario();
    }
  }, [scenarioId]);

  const buildKnowledgeBase = () => {
    if (!scenario) return "";
    return `
Context: ${scenario?.context || "Not specified"}
Description: ${scenario?.description || "Not specified"}
Instructions: ${scenario?.instructions || "Not specified"}
${scenario?.avatarRole ? `Role: ${scenario.avatarRole}` : ""}.
${selectedPersona ? `Persona: ${selectedPersona}` : "Helpful virtual assistant"}
${selectedTone ? `Tone: ${selectedTone}` : "Neutral"}

Please be conversational, helpful, and stay in character based on the provided context.
    `.trim();
  };

  const prevConfigRef = useRef<{ persona: string | null; tone: string | null }>({ persona: null, tone: null });

  useEffect(() => {
    if (
      scenario &&
      avatarId &&
      avatarSession &&
      selection === "/avatar/practice/session"
    ) {
      const knowledgeBase = buildKnowledgeBase();
      const configChanged = 
        prevConfigRef.current.persona !== selectedPersona || 
        prevConfigRef.current.tone !== selectedTone;
      
      if (configChanged && (avatarSession.preWarmedSession?.isReady || avatarSession.isWarming)) {
        console.log("Config changed, restarting warming with new persona/tone");
        prevConfigRef.current = { persona: selectedPersona, tone: selectedTone };
        avatarSession.restartWarming({
          avatarId: avatarId,
          knowledgeBase: knowledgeBase,
          language: "en",
        });
      } else if (!avatarSession.preWarmedSession?.isReady && !avatarSession.isWarming) {
        console.log("Pre-warming avatar session for:", avatarId);
        prevConfigRef.current = { persona: selectedPersona, tone: selectedTone };
        avatarSession.startWarming({
          avatarId: avatarId,
          knowledgeBase: knowledgeBase,
          language: "en",
        });
      }
    }
  }, [scenario, avatarId, avatarSession, selection, selectedPersona, selectedTone]);

  useEffect(() => {
    return () => {
      if (avatarSession && !avatarSession.preWarmedSession?.isReady) {
        avatarSession.cancelWarming();
      }
    };
  }, []);

  const startSession = () => {
    navigate(
      `${selection}?scenarioId=${scenarioId}&avatarId=${avatarId}&tone=${selectedTone}&persona=${selectedPersona}&autostart=true`,
    );
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty?.toLowerCase()) {
      case 'beginner':
      case 'easy':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'intermediate':
      case 'medium':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'advanced':
      case 'hard':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  if (loading || personasLoading || tonesLoading) {
    return (
      <ModernDashboardLayout>
        <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-lg text-gray-600">Loading scenario details...</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!scenario) {
    return (
      <ModernDashboardLayout>
        <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-3">
              Scenario Not Found
            </h1>
            <p className="text-gray-600 mb-6">
              The practice scenario you're looking for doesn't exist or may have
              been removed.
            </p>
            <Link to="/avatar/practice">
              <Button size="lg" data-testid="button-return-practice">
                <ChevronLeft className="w-4 h-4 mr-2" />
                Return to Practice
              </Button>
            </Link>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="min-h-screen bg-gray-50/50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 max-w-5xl">
          {/* Header */}
          <div className="mb-6">
            <Link
              to={`/avatar/practice/avatar-select?scenarioId=${scenarioId}`}
              className="inline-flex items-center text-gray-500 hover:text-primary mb-4 text-sm font-medium transition-colors"
              data-testid="link-back-avatar"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back to Avatar Selection
            </Link>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900" data-testid="text-page-title">
              Session Briefing
            </h1>
            <p className="text-gray-500 mt-1">
              Review the details below before starting your practice session
            </p>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Scenario Details */}
            <div className="lg:col-span-2 space-y-5">
              {/* Scenario Overview Card */}
              <Card className="border border-gray-200 shadow-sm overflow-hidden">
                <div className="bg-gradient-to-r from-primary/5 to-primary/10 px-6 py-4 border-b border-gray-100">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900" data-testid="text-scenario-name">
                        {scenario.name}
                      </h2>
                      <Badge 
                        variant="outline" 
                        className={`mt-2 ${getDifficultyColor(scenario.difficulty)}`}
                        data-testid="badge-difficulty"
                      >
                        {scenario.difficulty || "Beginner"} Level
                      </Badge>
                    </div>
                    <div className="p-3 bg-white rounded-xl shadow-sm">
                      <Target className="w-6 h-6 text-primary" />
                    </div>
                  </div>
                </div>
                
                <CardContent className="p-6 space-y-5">
                  {/* What You'll Practice */}
                  {scenario.description && (
                    <div data-testid="section-practice">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="p-1.5 bg-blue-100 rounded-lg">
                          <Lightbulb className="w-4 h-4 text-blue-600" />
                        </div>
                        <h3 className="font-semibold text-gray-900">What You'll Practice</h3>
                      </div>
                      <p className="text-gray-600 leading-relaxed pl-9">
                        {scenario.description}
                      </p>
                    </div>
                  )}

                  {/* The Scenario */}
                  {scenario.context && (
                    <div className="bg-amber-50/50 rounded-xl p-4 border border-amber-100" data-testid="section-scenario">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="p-1.5 bg-amber-100 rounded-lg">
                          <MessageSquare className="w-4 h-4 text-amber-600" />
                        </div>
                        <h3 className="font-semibold text-gray-900">The Scenario</h3>
                      </div>
                      <p className="text-gray-700 leading-relaxed pl-9">
                        {scenario.context}
                      </p>
                    </div>
                  )}

                  {/* Avatar Role - Who You're Speaking With */}
                  {scenario.avatarRole && (
                    <div className="bg-primary/5 rounded-xl p-4 border border-primary/10" data-testid="section-avatar-role">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="p-1.5 bg-primary/20 rounded-lg">
                          <User className="w-4 h-4 text-primary" />
                        </div>
                        <h3 className="font-semibold text-gray-900">Who You're Speaking With</h3>
                      </div>
                      <div className="pl-9">
                        <p className="text-lg font-medium text-primary mb-2">
                          {scenario.avatarRole}
                        </p>
                        <p className="text-gray-600 text-sm leading-relaxed">
                          The AI avatar will play this role throughout the conversation. They will respond and react based on this character's perspective and motivations.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Your Objective */}
                  {scenario.instructions && (
                    <div className="bg-green-50/50 rounded-xl p-4 border border-green-100" data-testid="section-objective">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="p-1.5 bg-green-100 rounded-lg">
                          <Target className="w-4 h-4 text-green-600" />
                        </div>
                        <h3 className="font-semibold text-gray-900">Your Objective</h3>
                      </div>
                      <p className="text-gray-700 leading-relaxed pl-9">
                        {scenario.instructions.includes("You are the") 
                          ? "Navigate this conversation effectively, demonstrating your communication and interpersonal skills. Listen carefully, respond thoughtfully, and work toward a positive outcome."
                          : scenario.instructions
                        }
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Session Settings & Start */}
            <div className="space-y-5">
              {/* Customize Session Card */}
              <Card className="border border-gray-200 shadow-sm" data-testid="card-settings">
                <div className="px-5 py-4 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <Settings2 className="w-5 h-5 text-gray-400" />
                    <h3 className="font-semibold text-gray-900">Customize Session</h3>
                  </div>
                </div>
                <CardContent className="p-5 space-y-4">
                  {/* Tone Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Avatar Tone
                    </label>
                    <Select
                      value={selectedTone || ""}
                      onValueChange={setSelectedTone}
                    >
                      <SelectTrigger className="w-full bg-white" data-testid="select-tone">
                        <SelectValue placeholder="Select a tone..." />
                      </SelectTrigger>
                      <SelectContent>
                        {tones.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500 mt-1.5">
                      How the avatar will communicate with you
                    </p>
                  </div>

                  {/* Persona Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Avatar Persona
                    </label>
                    <Select
                      value={selectedPersona || ""}
                      onValueChange={setSelectedPersona}
                    >
                      <SelectTrigger className="w-full bg-white" data-testid="select-persona">
                        <SelectValue placeholder="Select a persona..." />
                      </SelectTrigger>
                      <SelectContent>
                        {personas.map((p) => (
                          <SelectItem key={p} value={p}>
                            {p}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500 mt-1.5">
                      The personality style of the avatar
                    </p>
                  </div>

                  {/* Mode Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Session Mode
                    </label>
                    <Select defaultValue={selection} onValueChange={setSelection}>
                      <SelectTrigger className="w-full bg-white" data-testid="select-mode">
                        <SelectValue placeholder="Choose a mode" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="/avatar/practice/session">
                          Streaming Avatar
                        </SelectItem>
                        <SelectItem value="/avatar/roleplay/practice">
                          Audio Role Play
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500 mt-1.5">
                      Video avatar or voice-only experience
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Start Session Card */}
              <Card className="border-2 border-primary/20 shadow-sm bg-gradient-to-br from-primary/5 to-white" data-testid="card-start-session">
                <CardContent className="p-5">
                  <div className="text-center mb-4">
                    <h3 className="font-semibold text-gray-900 mb-1">Ready to Begin?</h3>
                    <p className="text-sm text-gray-500">
                      Your session will start immediately
                    </p>
                  </div>

                  <Button
                    size="lg"
                    onClick={startSession}
                    className="w-full py-6 text-base font-semibold bg-primary hover:bg-primary/90"
                    data-testid="button-start-session"
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Start Practice Session
                  </Button>

                  {/* Avatar warming status */}
                  {avatarSession && selection === "/avatar/practice/session" && (
                    <div className="mt-4 flex items-center justify-center gap-2 text-sm">
                      {avatarSession.isWarming ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                          <span className="text-gray-600">{avatarSession.warmingStatus}</span>
                          {avatarSession.warmingProgress > 0 && (
                            <span className="text-gray-400">({avatarSession.warmingProgress}%)</span>
                          )}
                        </>
                      ) : avatarSession.preWarmedSession?.isReady ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                          <span className="text-green-600 text-xs">Ready for instant start</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-primary/60" />
                          <span className="text-gray-500 text-xs">
                            {avatarSession.warmingStatus === "Will connect on start" || avatarSession.warmingStatus === "Server busy, retrying..." 
                              ? avatarSession.warmingStatus 
                              : "AI will connect when you start"}
                          </span>
                        </>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-center text-gray-400 mt-4">
                    Take your time — there's no wrong answer
                  </p>
                </CardContent>
              </Card>

              {/* Tips Card */}
              <Card className="border border-gray-200 shadow-sm bg-gray-50/50">
                <CardContent className="p-4">
                  <h4 className="font-medium text-gray-900 text-sm mb-2">Quick Tips</h4>
                  <ul className="text-xs text-gray-600 space-y-1.5">
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>Speak naturally as you would in a real conversation</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>Listen actively and respond to what the avatar says</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>You can end the session at any time</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
