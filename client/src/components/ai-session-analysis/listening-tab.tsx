
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChevronRight, ChevronDown } from "lucide-react"
import { useState } from "react"
import { TalkTimeBar } from "@/components/ai-session-analysis/charts/talk-time-bar"
import type { SpeechAnalytics } from "./types"

interface ListeningTabProps {
  analytics: SpeechAnalytics
}

export function ListeningTab({ analytics }: ListeningTabProps) {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    talkTime:true,
  })

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }))
  }

  return (
    <div className="space-y-6">
      {/* What went well */}
      <div>
        <div className="flex items-center space-x-2 mb-4">
          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
          <h3 className="font-medium">What went well</h3>
        </div>

        {/* Talk Time */}
        <Card className="mb-4">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center space-x-2">
                <Button variant="ghost" size="sm" onClick={() => toggleSection("talkTime")} className="p-0 h-auto">
                  {expandedSections.talkTime ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </Button>
                <span>Talk Time</span>
              </CardTitle>
              <span className="text-sm text-primary font-medium">{analytics.totalDuration}</span>
            </div>
          </CardHeader>
          {expandedSections.talkTime && (
            <CardContent>
              <TalkTimeBar
                userTime={analytics.talkTime.userTime}
                otherTime={analytics.talkTime.otherTime}
                className="space-y-4"
              />
            </CardContent>
          )}
        </Card>

        {/* Monologues */}
        {/* <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center space-x-2">
                <ChevronRight className="w-4 h-4" />
                <span>Monologues</span>
              </CardTitle>
              <span className="text-sm text-primary font-medium">0</span>
            </div>
          </CardHeader>
        </Card> */}
      </div>

      {/* What could have gone better */}
      <div>
        <div className="flex items-center space-x-2 mb-4">
          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
          <h3 className="font-medium">What could have gone better</h3>
        </div>

        {/* Questions */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center space-x-2">
                {/* <ChevronRight className="w-4 h-4" /> */}
                <span>Questions</span>
              </CardTitle>
              <span className="text-sm text-primary font-medium">{analytics?.listening?.questionsAsked||null}</span>
            </div>
          </CardHeader>
        </Card>
      </div>
    </div>
  )
}
