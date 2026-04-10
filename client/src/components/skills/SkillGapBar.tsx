interface SkillGapBarProps {
  skillName: string;
  currentLevel: number;
  requiredLevel: number;
  priority?: string;
}

export default function SkillGapBar({ skillName, currentLevel, requiredLevel, priority }: SkillGapBarProps) {
  const gap = requiredLevel - currentLevel;
  const currentPercent = (currentLevel / 5) * 100;
  const requiredPercent = (requiredLevel / 5) * 100;

  const gapColor =
    gap > 2 ? "text-red-600" : gap > 1 ? "text-orange-500" : gap > 0 ? "text-yellow-600" : "text-green-600";

  const barColor =
    gap > 2 ? "bg-red-400" : gap > 1 ? "bg-orange-400" : gap > 0 ? "bg-yellow-400" : "bg-green-400";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium truncate max-w-[200px]" title={skillName}>
          {skillName}
        </span>
        <div className="flex items-center gap-2">
          {priority && (
            <span
              className={`text-xs px-1.5 py-0.5 rounded ${
                priority === "critical"
                  ? "bg-red-100 text-red-700"
                  : priority === "important"
                    ? "bg-orange-100 text-orange-700"
                    : "bg-gray-100 text-gray-600"
              }`}
            >
              {priority}
            </span>
          )}
          <span className={`text-xs font-semibold ${gapColor}`}>
            {gap > 0 ? `Gap: ${gap.toFixed(1)}` : "Met"}
          </span>
        </div>
      </div>
      <div className="relative h-3 bg-gray-100 rounded-full overflow-hidden">
        <div className={`absolute h-full ${barColor} rounded-full transition-all`} style={{ width: `${currentPercent}%` }} />
        <div
          className="absolute h-full border-r-2 border-gray-800 border-dashed"
          style={{ left: `${requiredPercent}%` }}
          title={`Required: ${requiredLevel}`}
        />
      </div>
      <div className="flex justify-between text-xs text-gray-500">
        <span>Current: {currentLevel.toFixed(1)}</span>
        <span>Required: {requiredLevel.toFixed(1)}</span>
      </div>
    </div>
  );
}
