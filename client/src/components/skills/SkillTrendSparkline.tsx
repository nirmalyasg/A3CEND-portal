import { ResponsiveContainer, LineChart, Line, Tooltip } from "recharts";

interface DataPoint {
  date: string;
  score: number;
}

interface SkillTrendSparklineProps {
  data: DataPoint[];
  color?: string;
  height?: number;
}

export default function SkillTrendSparkline({ data, color = "#3b82f6", height = 40 }: SkillTrendSparklineProps) {
  if (data.length < 2) return <span className="text-xs text-gray-400">—</span>;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data}>
        <Line type="monotone" dataKey="score" stroke={color} strokeWidth={1.5} dot={false} />
        <Tooltip
          contentStyle={{ fontSize: 11, padding: "4px 8px" }}
          formatter={(value: number) => [value.toFixed(1), "Score"]}
          labelFormatter={(label) => new Date(label).toLocaleDateString()}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
