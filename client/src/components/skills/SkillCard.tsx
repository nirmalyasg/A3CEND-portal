import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";

interface SkillCardProps {
  skillName: string;
  domain: string;
  category: string;
  compositeScore: number | null;
  selfRating: number | null;
  managerRating: number | null;
  peerRating: number | null;
  clientRating: number | null;
  practiceRating: number | null;
  assessmentRating: number | null;
  courseRating: number | null;
  onSelfRateClick?: () => void;
}

const SOURCE_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  self: { bg: "bg-amber-100", text: "text-amber-800", label: "Self" },
  manager: { bg: "bg-blue-100", text: "text-blue-800", label: "Manager" },
  peer: { bg: "bg-green-100", text: "text-green-800", label: "Peer" },
  client: { bg: "bg-purple-100", text: "text-purple-800", label: "Client" },
  practice: { bg: "bg-teal-100", text: "text-teal-800", label: "Practice" },
  assessment: { bg: "bg-pink-100", text: "text-pink-800", label: "Assessment" },
  course: { bg: "bg-indigo-100", text: "text-indigo-800", label: "Course" },
};

function RatingBadge({ source, rating }: { source: string; rating: number | null }) {
  if (rating === null || rating === undefined) return null;
  const style = SOURCE_COLORS[source];
  if (!style) return null;

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${style.bg} ${style.text}`}>
      {style.label}: {rating.toFixed(1)}
    </span>
  );
}

function StarDisplay({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i <= Math.round(score) ? "fill-yellow-400 text-yellow-400" : "text-gray-200"}`}
        />
      ))}
      <span className="ml-1 text-sm font-semibold text-gray-700">{score.toFixed(1)}</span>
    </div>
  );
}

export default function SkillCard({
  skillName,
  domain,
  category,
  compositeScore,
  selfRating,
  managerRating,
  peerRating,
  clientRating,
  practiceRating,
  assessmentRating,
  courseRating,
  onSelfRateClick,
}: SkillCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h4 className="font-semibold text-sm">{skillName}</h4>
            <div className="flex items-center gap-1 mt-0.5">
              <Badge variant="outline" className="text-xs">
                {domain}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {category}
              </Badge>
            </div>
          </div>
          {compositeScore !== null && compositeScore > 0 && <StarDisplay score={compositeScore} />}
        </div>

        <div className="flex flex-wrap gap-1 mt-3">
          <RatingBadge source="self" rating={selfRating} />
          <RatingBadge source="manager" rating={managerRating} />
          <RatingBadge source="peer" rating={peerRating} />
          <RatingBadge source="client" rating={clientRating} />
          <RatingBadge source="practice" rating={practiceRating} />
          <RatingBadge source="assessment" rating={assessmentRating} />
          <RatingBadge source="course" rating={courseRating} />
        </div>

        {onSelfRateClick && (
          <button
            onClick={onSelfRateClick}
            className="mt-3 text-xs text-blue-600 hover:text-blue-800 font-medium"
          >
            {selfRating ? "Update self-rating" : "Rate yourself"}
          </button>
        )}
      </CardContent>
    </Card>
  );
}
