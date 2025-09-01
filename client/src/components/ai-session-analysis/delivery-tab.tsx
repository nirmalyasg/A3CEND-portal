
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChevronRight, ChevronDown } from "lucide-react"
import { useState } from "react"
import { Line, LineChart, XAxis, YAxis, ResponsiveContainer } from "recharts"
import { PacingGauge } from "@/components/ai-session-analysis/charts/pacing-gauge"
import type { SpeechAnalytics } from "@/lib/types"

interface DeliveryTabProps {
  analytics: SpeechAnalytics
}

export function DeliveryTab({ analytics }: DeliveryTabProps) {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    pacing: true,
  })

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }))
  }

  // Convert pacing data for chart
  const pacingData = analytics.delivery.pacingVariation.map((point) => ({
    time: `${point.timestamp}:00`,
    wpm: point.wpm,
  }))

  return (
    <div className="space-y-6">
      {/* What went well */}
      <div>
        <div className="flex items-center space-x-2 mb-4">
          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
          <h3 className="font-medium">What went well</h3>
        </div>

        {/* Pacing */}
        <Card className="mb-4">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center space-x-2">
                <Button variant="ghost" size="sm" onClick={() => toggleSection("pacing")} className="p-0 h-auto">
                  {expandedSections.pacing ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </Button>
                <span>Pacing</span>
              </CardTitle>
              <span className="text-sm text-primary font-medium">{analytics.delivery.averagePacing} words/minute</span>
            </div>
          </CardHeader>
          {expandedSections.pacing && (
            <CardContent>
              <div className="space-y-6">
                <p className="text-sm text-center text-muted-foreground">Your pace sounded relaxed.</p>
                <div className="text-center">
                  <Button variant="link" size="sm" className="text-primary">
                    Learn more about pacing ↗
                  </Button>
                </div>

                <div className="flex justify-center">
                  <PacingGauge value={analytics.delivery.averagePacing} />
                </div>

                {/* Pacing Variation Chart */}
                <div>
                  <h4 className="text-sm font-medium mb-3 text-center">Pacing Variation</h4>
                  <div className="h-32 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={pacingData}>
                        <XAxis
                          dataKey="time"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                        />
                        <YAxis hide />
                        <Line
                          type="monotone"
                          dataKey="wpm"
                          stroke="hsl(var(--primary))"
                          strokeWidth={3}
                          dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 4 }}
                          activeDot={{ r: 6, stroke: "hsl(var(--primary))", strokeWidth: 2 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center mt-2">
                    <div className="flex items-center space-x-2 text-xs">
                      <div className="w-3 h-3 bg-purple-200 rounded-sm"></div>
                      <span className="text-muted-foreground">Conversational</span>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-center text-muted-foreground">
                  <span className="font-medium">Vary your pace</span> to keep your audience engaged.{" "}
                  <span className="font-medium">Practice sections</span> where your pace is flat.
                </p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* What could have gone better */}
      <div>
        <div className="flex items-center space-x-2 mb-4">
          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
          <h3 className="font-medium">What could have gone better</h3>
        </div>

        {/* Pauses */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center space-x-2">
                {/* <ChevronRight className="w-4 h-4" /> */}
                <span>Pauses</span>
              </CardTitle>
                <span className="text-sm text-sm text-primary font-medium">{analytics.delivery.pauseCount} times</span>
            </div>
          </CardHeader>
        </Card>
      </div>
    </div>
  )
}
