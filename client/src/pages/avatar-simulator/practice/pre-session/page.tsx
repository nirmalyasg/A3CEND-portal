import { useEffect, useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Progress } from "@/components/ui/progress";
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
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useAvatarSession } from "@/contexts/AvatarSessionContext";
import { Loader2, CheckCircle2, Sparkles } from "lucide-react";

interface Scenario {
  id: string;
  name: string;
  description: string;
  context: string;
  difficulty: string;
  avatarRole?: string;
  instructions?: string;
}
// const personas = [
//   "Supportive but firm",
//   "Skeptical but open-minded",
//   "Stressed but professional",
//   "Cautious yet collaborative",
//   "Confident and assertive",
//   "Empathetic and patient",
//   "Direct but respectful",
//   "Curious and open-minded",
//   "Detail-oriented and analytical",
//   "Calm under pressure"
// ]
// const tones = [
//   "Supportive",
//   "Challenging",
//   "Analytical",
//   "Urgent",
//   "Diplomatic"
// ]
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
  async function fetchPersonas(): Promise<Persona[]> {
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
  async function fetchTones(): Promise<Tone[]> {
    const res = await fetch("/api/avatar/tones");
    const result = await res.json();
    if (!res.ok) throw new Error(result?.error || "Failed to fetch tones");
    if (!result.data) throw new Error("No personas found");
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

  if (loading || personasLoading || tonesLoading) {
    return (
      <ModernDashboardLayout>
        <div className="min-h-screen bg-white flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-lg text-gray-600">Loading scenario details...</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!scenario) {
    return (
      <ModernDashboardLayout>
        <div className="min-h-screen bg-white flex items-center justify-center">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
              <svg
                className="w-8 h-8 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-3">
              Scenario Not Found
            </h1>
            <p className="text-gray-600 mb-6">
              The practice scenario you're looking for doesn't exist or may have
              been removed.
            </p>
            <Link to="/avatar/practice">
              <Button color="primary" size="lg">
                ← Return to Practice
              </Button>
            </Link>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="min-h-screen bg-white">
        <div className="container mx-auto px-6 py-8 max-w-4xl">
          {/* Simplified Header */}
          <div className="mb-8">
            <Link
              to={`/avatar/practice/avatar-select${window.location.search}`}
              className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-4 font-medium"
            >
              ← Back to Avatar Selection
            </Link>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Ready to Practice?
            </h1>
            <p className="text-lg text-gray-600">
              Review the scenario details below, then start your practice
              session.
            </p>
          </div>

          {/* Streamlined Scenario Card */}
          <Card className="mb-8 border-2 border-gray-100">
            <div className="p-8">
              {/* Scenario Header */}
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-gray-900 mb-3">
                    {scenario.name}
                  </h2>
                  <Badge variant="outline" className="text-sm px-3 py-1">
                    {scenario.difficulty || "Beginner"} Level
                  </Badge>
                </div>
                <div className="ml-6 p-4 bg-blue-50 rounded-xl">
                  <svg
                    className="w-8 h-8 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>
              </div>

              {/* Scenario Content */}
              <div className="space-y-6">
                {scenario.description && (
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                      <svg
                        className="w-5 h-5 text-blue-600 mr-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      What You'll Practice
                    </h3>
                    <p className="text-gray-700 leading-relaxed">
                      {scenario.description}
                    </p>
                  </div>
                )}

                {scenario.context && (
                  <div className="bg-amber-50 rounded-lg p-6">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                      <svg
                        className="w-5 h-5 text-amber-600 mr-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                        />
                      </svg>
                      The Scenario
                    </h3>
                    <p className="text-gray-700 leading-relaxed">
                      {scenario.context}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Enhanced Action Section */}
          {/* <div className="text-center">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-8">
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Ready to Begin?
              </h3>
              <p className="text-gray-600 mb-6">
                Your practice session will start immediately. Take your time and
                remember there's no wrong answer.
              </p>
              <div className="w-fit flex justify-center">
                <Select defaultValue={selection} onValueChange={setSelection}>
                  {" "}
                  <SelectTrigger className="w-full">
                    {" "}
                    <SelectValue placeholder="Choose a mode" />{" "}
                  </SelectTrigger>{" "}
                  <SelectContent>
                    {" "}
                    <SelectItem value="/avatar/practice/session">
                      {" "}
                      Streaming Avatar{" "}
                    </SelectItem>{" "}
                    <SelectItem value="/avatar/roleplay/practice">
                      {" "}
                      Audio Role Play{" "}
                    </SelectItem>{" "}
                  </SelectContent>{" "}
                </Select>
              </div>
              <Button
                color="primary"
                size="lg"
                onClick={startSession}
                className="px-10 py-4 text-lg font-semibold min-w-[250px]"
              >
                Start Practice Session →
              </Button>
            </div>
          </div> */}
          <div className="text-center">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-8">
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Ready to Begin?
              </h3>
              <p className="text-gray-600 mb-6">
                Your practice session will start immediately. Take your time and
                remember there's no wrong answer.
              </p>

              <div className="flex flex-col items-center space-y-4">
                <p className="my-2">
                  {scenario.avatarRole && (
                    <>
                      Role:{" "}
                      <span className="font-semibold">
                        {scenario.avatarRole}
                      </span>
                    </>
                  )}
                </p>
                <div>
                  <Select
                    value={selectedTone || ""}
                    onValueChange={setSelectedTone}
                  >
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Choose a tone" />
                    </SelectTrigger>
                    <SelectContent>
                      {tones.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  {/* <label className="block mb-1 font-medium">Persona</label> */}
                  <Select
                    value={selectedPersona || ""}
                    onValueChange={setSelectedPersona}
                  >
                    <SelectTrigger className="w-64">
                      <SelectValue placeholder="Choose a persona" />
                    </SelectTrigger>
                    <SelectContent>
                      {personas.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Select defaultValue={selection} onValueChange={setSelection}>
                  <SelectTrigger className="w-[250px]">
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

                <Button
                  color="primary"
                  size="lg"
                  onClick={startSession}
                  className="px-10 py-4 text-lg font-semibold min-w-[250px]"
                >
                  Start Practice Session →
                </Button>

                {avatarSession && selection === "/avatar/practice/session" && (
                  <div className="mt-4 flex items-center justify-center gap-2 text-sm">
                    {avatarSession.isWarming ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                        <span className="text-gray-600">{avatarSession.warmingStatus}</span>
                        <span className="text-gray-400">({avatarSession.warmingProgress}%)</span>
                      </>
                    ) : avatarSession.preWarmedSession?.isReady ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        <span className="text-green-600">AI assistant ready - instant start!</span>
                      </>
                    ) : avatarSession.warmingStatus ? (
                      <span className="text-amber-600">{avatarSession.warmingStatus}</span>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-blue-400" />
                        <span className="text-gray-500">AI assistant will be prepared when you start</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
