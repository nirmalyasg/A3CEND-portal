import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Star, CheckCircle, AlertCircle } from "lucide-react";

interface SkillToRate {
  id: number;
  name: string;
  domain: string;
  category: string;
  description: string | null;
  levelGuide: Record<string, string> | null;
}

interface AssessmentData {
  assessorName: string;
  assessmentType: string;
  employeeName: string;
  skills: SkillToRate[];
}

export default function SkillAssessmentTake({ token }: { token: string }) {
  const { toast } = useToast();
  const [ratings, setRatings] = useState<Record<number, number>>({});
  const [comments, setComments] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const { data, isLoading, error } = useQuery<AssessmentData>({
    queryKey: [`/api/skills-core/assessments/take/${token}`],
    retry: false,
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/api/skills-core/assessments/take/${token}/submit`, {
        method: "POST",
        body: JSON.stringify({
          ratings: Object.fromEntries(Object.entries(ratings).map(([k, v]) => [k, v])),
          comments: Object.fromEntries(Object.entries(comments).filter(([, v]) => v.trim())),
        }),
      }),
    onSuccess: () => {
      setSubmitted(true);
      toast({ title: "Assessment submitted successfully!" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Thank You!</h2>
            <p className="text-gray-600">Your assessment has been submitted successfully. The employee will be notified.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <AlertCircle className="h-16 w-16 text-red-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Assessment Unavailable</h2>
            <p className="text-gray-600">
              {(error as Error)?.message?.includes("expired")
                ? "This assessment has expired."
                : (error as Error)?.message?.includes("completed")
                  ? "This assessment has already been completed."
                  : "The assessment link is invalid or has expired."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const allRated = data.skills.every((s) => ratings[s.id] !== undefined);

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Skill Assessment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-gray-600">
              Hi <strong>{data.assessorName}</strong>, you've been invited to assess{" "}
              <strong>{data.employeeName}</strong>'s skills as their{" "}
              <strong>{data.assessmentType}</strong>.
            </p>
            <p className="text-sm text-gray-500">
              Please rate each skill from 1 (Beginner) to 5 (Expert). Comments are optional but appreciated.
            </p>
          </CardContent>
        </Card>

        {data.skills.map((skill) => (
          <Card key={skill.id}>
            <CardContent className="p-4 space-y-3">
              <div>
                <h4 className="font-semibold">{skill.name}</h4>
                <p className="text-xs text-gray-500">{skill.domain} / {skill.category}</p>
                {skill.description && <p className="text-sm text-gray-600 mt-1">{skill.description}</p>}
              </div>

              {/* Level guide */}
              {skill.levelGuide && (
                <div className="bg-gray-50 rounded p-2 text-xs space-y-0.5">
                  {Object.entries(skill.levelGuide).map(([level, desc]) => (
                    <div key={level} className={`${ratings[skill.id] === parseInt(level) ? "font-semibold text-blue-700" : "text-gray-500"}`}>
                      {level}: {desc}
                    </div>
                  ))}
                </div>
              )}

              {/* Star rating */}
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button key={v} onClick={() => setRatings({ ...ratings, [skill.id]: v })} className="p-0.5">
                    <Star
                      className={`h-7 w-7 transition-colors ${
                        v <= (ratings[skill.id] ?? 0)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-gray-200 hover:text-yellow-300"
                      }`}
                    />
                  </button>
                ))}
                {ratings[skill.id] && <span className="ml-2 text-sm font-medium">{ratings[skill.id]}/5</span>}
              </div>

              {/* Comments */}
              <Textarea
                placeholder="Optional comments..."
                value={comments[skill.id] || ""}
                onChange={(e) => setComments({ ...comments, [skill.id]: e.target.value })}
                className="text-sm"
                rows={2}
              />
            </CardContent>
          </Card>
        ))}

        <Button
          onClick={() => submitMutation.mutate()}
          disabled={!allRated || submitMutation.isPending}
          className="w-full py-3"
          size="lg"
        >
          {submitMutation.isPending ? (
            <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Submitting...</>
          ) : (
            `Submit Assessment (${Object.keys(ratings).length}/${data.skills.length} rated)`
          )}
        </Button>
      </div>
    </div>
  );
}
