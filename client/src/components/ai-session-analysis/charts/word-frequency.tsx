
import { Bar, BarChart, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { SpeechAnalytics } from "../types"

interface WordFrequencyProps {
  analytics: SpeechAnalytics
  className?: string
}

export function WordFrequency({ analytics, className }: WordFrequencyProps) {
  // Combine filler and weak words for visualization
  const wordData = [
    ...analytics.wordChoice.fillerWords.map((word) => ({
      word: word.word,
      count: word.count,
      type: "filler",
      color: "hsl(var(--chart-1))",
    })),
    ...analytics.wordChoice.weakWords.map((word) => ({
      word: word.word,
      count: word.count,
      type: "weak",
      color: "hsl(var(--chart-2))",
    })),
  ].sort((a, b) => b.count - a.count)

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium">{`"${label}"`}</p>
          <p className="text-sm" style={{ color: payload[0].color }}>
            {`Count: ${payload[0].value}`}
          </p>
          <p className="text-xs text-muted-foreground capitalize">{`${data.type} word`}</p>
        </div>
      )
    }
    return null
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-base">Word Usage Frequency</CardTitle>
      </CardHeader>
      <CardContent>
        {wordData.length > 0 ? (
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wordData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <XAxis
                  dataKey="word"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="count"
                  fill="hsl(var(--primary))"
                  radius={[4, 4, 0, 0]}
                  className="transition-all duration-300"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-48 flex items-center justify-center text-muted-foreground">
            <p>No problematic words detected</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
