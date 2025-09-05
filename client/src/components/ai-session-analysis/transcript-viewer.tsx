import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import type { TranscriptItem } from "./types"
import { Play, User, Bot } from "lucide-react"

interface TranscriptViewerProps {
  transcript: TranscriptItem[]
  currentTime?: number
  onSeekToTime?: (time: number) => void
}

export function TranscriptViewer({ transcript, currentTime = 0, onSeekToTime }: TranscriptViewerProps) {
  const [activeItemId, setActiveItemId] = useState<string | null>(null)

  useEffect(() => {
    // Find the active transcript item based on current time
    const currentTimeMs = currentTime * 1000
    const activeItem = transcript.find((item, index) => {
      const nextItem = transcript[index + 1]
      return currentTimeMs >= item.createdAtMs && (!nextItem || currentTimeMs < nextItem.createdAtMs)
    })

    setActiveItemId(activeItem?.itemId || null)
  }, [currentTime, transcript])

  const handleSeekToItem = (item: TranscriptItem) => {
    const timeInSeconds = item.createdAtMs / 1000
    onSeekToTime?.(timeInSeconds)
  }

  const formatTimestamp = (timestamp: string) => {
    return timestamp 
  }
  const skipPhrases = [
    "● User speaking",
      "● Avatar speaking",
      "Listening to you...",
      "Avatar speaking...",
      "Voice chat",
      "Ending session",
      "Session ended",]
  return (
    <Card className="max-h-[90vh] overflow-scroll ">
      <CardContent className="p-0">
        <div className="h-full overflow-y-auto">
          {transcript?.filter((item) => !skipPhrases.some((phrase) => item?.text?.includes(phrase))).map((item) => (
              <div
                key={item?.itemId}
                className={`p-4 border-b border-border transition-colors ${
                  activeItemId === item?.itemId ? "bg-primary/5 border-primary/20" : "hover:bg-muted/50"
                }`}
              >
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-1">
                    {item?.speaker === "user" ? (
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-primary-foreground" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                        <Bot className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">{item.speaker === "user" ? "You" : "Assistant"}</span>
                      {/* <div className="flex items-center space-x-2">
                        <span className="text-xs text-muted-foreground">{formatTimestamp(item.timestamp)}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSeekToItem(item)}
                          className="h-6 w-6 p-0"
                        >
                          <Play className="w-3 h-3" />
                        </Button>
                      </div> */}
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">{item.text}</p>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </CardContent>
    </Card>
  )
}
