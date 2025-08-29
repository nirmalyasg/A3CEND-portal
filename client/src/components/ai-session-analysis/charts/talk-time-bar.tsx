
import { useMemo } from "react"

interface TalkTimeBarProps {
  userTime: number
  otherTime: number
  className?: string
  showLabels?: boolean
}

export function TalkTimeBar({ userTime, otherTime, className, showLabels = true }: TalkTimeBarProps) {
  const { userPercentage, otherPercentage } = useMemo(() => {
    const total = userTime + otherTime
    return {
      userPercentage: total > 0 ? (userTime / total) * 100 : 0,
      otherPercentage: total > 0 ? (otherTime / total) * 100 : 0,
    }
  }, [userTime, otherTime])

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`
  }

  return (
    <div className={className}>
      {/* Time labels */}
      {showLabels && (
        <div className="flex justify-between text-sm text-muted-foreground mb-2">
          <span>Others: {formatTime(otherTime)}</span>
          <span>You: {formatTime(userTime)}</span>
        </div>
      )}

      {/* Progress bar */}
      <div className="relative h-8 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-500 transition-all duration-1000 ease-out"
          style={{ width: `${otherPercentage}%` }}
        />
        <div
          className="h-full bg-purple-500 transition-all duration-1000 ease-out absolute top-0"
          style={{
            width: `${userPercentage}%`,
            left: `${otherPercentage}%`,
          }}
        />
      </div>

      {/* Legend */}
      {showLabels && (
        <div className="flex items-center justify-center space-x-6 text-sm mt-3">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded-sm"></div>
            <span>Others ({Math.round(otherPercentage)}%)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-purple-500 rounded-sm"></div>
            <span>You ({Math.round(userPercentage)}%)</span>
          </div>
        </div>
      )}
    </div>
  )
}
