import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface HeatmapCell {
  userId: number;
  userName: string;
  skillId: number;
  skillName: string;
  compositeScore: number | null;
  requiredLevel: number | null;
  gap: number | null;
}

interface SkillHeatmapProps {
  data: HeatmapCell[];
  users: { id: number; name: string }[];
  skills: { id: number; name: string }[];
}

function getCellColor(score: number | null, gap: number | null): string {
  if (score === null || score === 0) return "bg-gray-100";
  if (gap !== null) {
    if (gap <= 0) return "bg-green-200";
    if (gap <= 1) return "bg-yellow-200";
    if (gap <= 2) return "bg-orange-200";
    return "bg-red-200";
  }
  // If no gap data, color by absolute score
  if (score >= 4) return "bg-green-200";
  if (score >= 3) return "bg-yellow-200";
  if (score >= 2) return "bg-orange-200";
  return "bg-red-200";
}

export default function SkillHeatmap({ data, users, skills }: SkillHeatmapProps) {
  const dataMap = new Map<string, HeatmapCell>();
  data.forEach((cell) => {
    dataMap.set(`${cell.userId}-${cell.skillId}`, cell);
  });

  if (users.length === 0 || skills.length === 0) {
    return <div className="text-center text-gray-500 py-8">No data available for heatmap</div>;
  }

  return (
    <TooltipProvider>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse">
          <thead>
            <tr>
              <th className="sticky left-0 bg-white z-10 p-2 text-left text-xs font-medium text-gray-500 border-b">
                Team Member
              </th>
              {skills.map((skill) => (
                <th key={skill.id} className="p-1 text-center border-b min-w-[60px]">
                  <span className="text-xs font-medium text-gray-500 writing-mode-vertical" title={skill.name}>
                    {skill.name.length > 12 ? skill.name.substring(0, 10) + ".." : skill.name}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td className="sticky left-0 bg-white z-10 p-2 text-sm font-medium border-b whitespace-nowrap">
                  {user.name}
                </td>
                {skills.map((skill) => {
                  const cell = dataMap.get(`${user.id}-${skill.id}`);
                  const score = cell?.compositeScore ?? null;
                  const gap = cell?.gap ?? null;

                  return (
                    <td key={skill.id} className="p-1 border-b">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div
                            className={`w-full h-8 rounded ${getCellColor(score, gap)} flex items-center justify-center cursor-default`}
                          >
                            <span className="text-xs font-medium">
                              {score !== null && score > 0 ? score.toFixed(1) : "—"}
                            </span>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="font-medium">{user.name} — {skill.name}</p>
                          <p>Score: {score?.toFixed(1) ?? "N/A"}</p>
                          {gap !== null && <p>Gap: {gap > 0 ? gap.toFixed(1) : "Met"}</p>}
                        </TooltipContent>
                      </Tooltip>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </TooltipProvider>
  );
}
