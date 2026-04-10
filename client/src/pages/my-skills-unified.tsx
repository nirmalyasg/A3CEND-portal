import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Star, Plus, Send, TrendingUp, Target, Sparkles } from "lucide-react";
import SkillRadarChart from "@/components/skills/SkillRadarChart";
import SkillCard from "@/components/skills/SkillCard";
import SkillGapBar from "@/components/skills/SkillGapBar";

interface SkillProfile {
  profile: {
    id: number;
    userId: number;
    skillId: number;
    selfRating: number | null;
    managerRating: number | null;
    peerRating: number | null;
    clientRating: number | null;
    practiceRating: number | null;
    assessmentRating: number | null;
    courseRating: number | null;
    compositeScore: number | null;
    totalDataPoints: number;
  };
  skill: {
    id: number;
    name: string;
    domain: string;
    category: string;
    levelGuide: Record<string, string> | null;
  };
}

interface SkillGap {
  skillId: number;
  skillName: string;
  domain: string;
  requiredLevel: number;
  compositeScore: number;
  gap: number;
  priority: string;
}

export default function MySkillsUnified() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selfRatingSkillId, setSelfRatingSkillId] = useState<number | null>(null);
  const [selfRatingValue, setSelfRatingValue] = useState(3);
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [requestSkillName, setRequestSkillName] = useState("");
  const [requestCategory, setRequestCategory] = useState("");
  const [requestJustification, setRequestJustification] = useState("");
  const [assessDialogOpen, setAssessDialogOpen] = useState(false);
  const [assessorName, setAssessorName] = useState("");
  const [assessorEmail, setAssessorEmail] = useState("");
  const [assessmentType, setAssessmentType] = useState("manager");

  const { data: profiles = [], isLoading } = useQuery<SkillProfile[]>({
    queryKey: ["/api/skills-core/profile"],
    enabled: !!user?.id,
  });

  const { data: gaps = [] } = useQuery<SkillGap[]>({
    queryKey: [`/api/skills-core/profile/${user?.id}/gaps`],
    enabled: !!user?.id,
  });

  const selfRateMutation = useMutation({
    mutationFn: (data: { skillId: number; rating: number }) =>
      apiRequest("/api/skills-core/profile/self-rating", { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/skills-core/profile"] });
      toast({ title: "Self-rating updated" });
      setSelfRatingSkillId(null);
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const requestMutation = useMutation({
    mutationFn: (data: any) =>
      apiRequest("/api/skills-core/requests", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      toast({ title: "Skill request submitted" });
      setRequestDialogOpen(false);
      setRequestSkillName("");
      setRequestCategory("");
      setRequestJustification("");
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const inviteMutation = useMutation({
    mutationFn: (data: any) =>
      apiRequest("/api/skills-core/assessments/invite", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: (data) => {
      toast({ title: "Assessment invitation sent", description: `Share the link: ${data.assessmentUrl}` });
      setAssessDialogOpen(false);
      setAssessorName("");
      setAssessorEmail("");
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  // Prepare radar chart data (top 8 skills by composite score)
  const radarData = profiles
    .filter((p) => p.profile.compositeScore && p.profile.compositeScore > 0)
    .sort((a, b) => (b.profile.compositeScore ?? 0) - (a.profile.compositeScore ?? 0))
    .slice(0, 8)
    .map((p) => ({
      name: p.skill.name,
      current: p.profile.compositeScore ?? 0,
      required: gaps.find((g) => g.skillId === p.skill.id)?.requiredLevel,
    }));

  const topGaps = gaps.filter((g) => g.gap > 0).slice(0, 3);

  return (
    <ModernDashboardLayout>
      {isLoading ? (
        <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : (
        <div className="space-y-6">
          {/* Action Buttons */}
          <div className="flex gap-3">
            <Dialog open={requestDialogOpen} onOpenChange={setRequestDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline"><Plus className="h-4 w-4 mr-1" /> Request New Skill</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Request a New Skill</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Skill Name *</Label><Input value={requestSkillName} onChange={(e) => setRequestSkillName(e.target.value)} /></div>
                  <div><Label>Category</Label><Input value={requestCategory} onChange={(e) => setRequestCategory(e.target.value)} /></div>
                  <div><Label>Justification</Label><Textarea value={requestJustification} onChange={(e) => setRequestJustification(e.target.value)} /></div>
                  <Button onClick={() => requestMutation.mutate({ skillName: requestSkillName, category: requestCategory, justification: requestJustification })} disabled={!requestSkillName} className="w-full">
                    Submit Request
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={assessDialogOpen} onOpenChange={setAssessDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline"><Send className="h-4 w-4 mr-1" /> Invite Assessor</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Invite Skill Assessor</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Assessor Name *</Label><Input value={assessorName} onChange={(e) => setAssessorName(e.target.value)} /></div>
                  <div><Label>Assessor Email *</Label><Input type="email" value={assessorEmail} onChange={(e) => setAssessorEmail(e.target.value)} /></div>
                  <div>
                    <Label>Assessment Type</Label>
                    <select
                      value={assessmentType}
                      onChange={(e) => setAssessmentType(e.target.value)}
                      className="w-full border rounded-md p-2 text-sm"
                    >
                      <option value="manager">Manager</option>
                      <option value="peer">Peer</option>
                      <option value="client">Client</option>
                    </select>
                  </div>
                  <Button onClick={() => inviteMutation.mutate({ assessorName, assessorEmail, assessmentType })} disabled={!assessorName || !assessorEmail} className="w-full">
                    Send Invitation
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Overview Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Radar Chart */}
            {radarData.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Sparkles className="h-5 w-5" /> Skill Profile</CardTitle></CardHeader>
                <CardContent>
                  <SkillRadarChart data={radarData} showRequired={radarData.some((d) => d.required !== undefined)} />
                </CardContent>
              </Card>
            )}

            {/* Top Skill Gaps */}
            {topGaps.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Target className="h-5 w-5" /> Top Skill Gaps</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {topGaps.map((gap) => (
                    <SkillGapBar
                      key={gap.skillId}
                      skillName={gap.skillName}
                      currentLevel={gap.compositeScore}
                      requiredLevel={gap.requiredLevel}
                      priority={gap.priority}
                    />
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Skills by Domain */}
          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">All Skills ({profiles.length})</TabsTrigger>
              {Array.from(new Set(profiles.map((p) => p.skill.domain))).sort().map((domain) => (
                <TabsTrigger key={domain} value={domain}>
                  {domain} ({profiles.filter((p) => p.skill.domain === domain).length})
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="all" className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {profiles.map((p) => (
                  <SkillCard
                    key={p.profile.id}
                    skillName={p.skill.name}
                    domain={p.skill.domain}
                    category={p.skill.category}
                    compositeScore={p.profile.compositeScore}
                    selfRating={p.profile.selfRating}
                    managerRating={p.profile.managerRating}
                    peerRating={p.profile.peerRating}
                    clientRating={p.profile.clientRating}
                    practiceRating={p.profile.practiceRating}
                    assessmentRating={p.profile.assessmentRating}
                    courseRating={p.profile.courseRating}
                    onSelfRateClick={() => {
                      setSelfRatingSkillId(p.skill.id);
                      setSelfRatingValue(p.profile.selfRating ?? 3);
                    }}
                  />
                ))}
              </div>
            </TabsContent>

            {Array.from(new Set(profiles.map((p) => p.skill.domain))).sort().map((domain) => (
              <TabsContent key={domain} value={domain} className="mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {profiles
                    .filter((p) => p.skill.domain === domain)
                    .map((p) => (
                      <SkillCard
                        key={p.profile.id}
                        skillName={p.skill.name}
                        domain={p.skill.domain}
                        category={p.skill.category}
                        compositeScore={p.profile.compositeScore}
                        selfRating={p.profile.selfRating}
                        managerRating={p.profile.managerRating}
                        peerRating={p.profile.peerRating}
                        clientRating={p.profile.clientRating}
                        practiceRating={p.profile.practiceRating}
                        assessmentRating={p.profile.assessmentRating}
                        courseRating={p.profile.courseRating}
                        onSelfRateClick={() => {
                          setSelfRatingSkillId(p.skill.id);
                          setSelfRatingValue(p.profile.selfRating ?? 3);
                        }}
                      />
                    ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>

          {profiles.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center">
                <TrendingUp className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No skills in your profile yet.</p>
                <p className="text-gray-400 text-sm mt-1">Browse the skill catalog to add skills to your profile.</p>
                <Button variant="outline" className="mt-4" onClick={() => window.location.href = "/skill-catalog"}>
                  Browse Skill Catalog
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Self-Rating Dialog */}
          <Dialog open={selfRatingSkillId !== null} onOpenChange={(open) => { if (!open) setSelfRatingSkillId(null); }}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  Rate: {profiles.find((p) => p.skill.id === selfRatingSkillId)?.skill.name}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <button key={v} onClick={() => setSelfRatingValue(v)} className="p-1">
                      <Star
                        className={`h-8 w-8 ${v <= selfRatingValue ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-center text-sm text-gray-500">{selfRatingValue}/5</p>
                <Button
                  onClick={() => selfRatingSkillId && selfRateMutation.mutate({ skillId: selfRatingSkillId, rating: selfRatingValue })}
                  className="w-full"
                >
                  Save Rating
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </ModernDashboardLayout>
  );
}
