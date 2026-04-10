import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, Tooltip } from "recharts";

interface SkillData {
  name: string;
  current: number;
  required?: number;
}

interface SkillRadarChartProps {
  data: SkillData[];
  showRequired?: boolean;
}

export default function SkillRadarChart({ data, showRequired = false }: SkillRadarChartProps) {
  if (data.length === 0) return null;

  // Truncate long names for display
  const chartData = data.map((d) => ({
    ...d,
    displayName: d.name.length > 20 ? d.name.substring(0, 18) + "..." : d.name,
  }));

  return (
    <ResponsiveContainer width="100%" height={350}>
      <RadarChart data={chartData} cx="50%" cy="50%" outerRadius="75%">
        <PolarGrid />
        <PolarAngleAxis dataKey="displayName" tick={{ fontSize: 11 }} />
        <PolarRadiusAxis angle={90} domain={[0, 5]} tickCount={6} tick={{ fontSize: 10 }} />
        <Radar name="Current Level" dataKey="current" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
        {showRequired && (
          <Radar name="Required Level" dataKey="required" stroke="#ef4444" fill="#ef4444" fillOpacity={0.1} strokeDasharray="5 5" />
        )}
        <Tooltip />
        <Legend />
      </RadarChart>
    </ResponsiveContainer>
  );
}
