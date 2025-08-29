import { useMemo } from "react"

interface PacingGaugeProps {
  value: number
  min?: number
  max?: number
  size?: number
  className?: string
}

export function PacingGauge({ value, min = 60, max = 200, size = 200, className }: PacingGaugeProps) {
  const { strokeDasharray, strokeDashoffset, color } = useMemo(() => {
    const normalizedValue = Math.max(min, Math.min(max, value))
    const percentage = (normalizedValue - min) / (max - min)
    const circumference = 2 * Math.PI * 70 // radius = 70
    const strokeDasharray = circumference
    const strokeDashoffset = circumference - percentage * circumference * 0.75 // 75% of circle

    let color = "hsl(var(--primary))"
    if (normalizedValue < 80) color = "hsl(var(--destructive))"
    else if (normalizedValue > 160) color = "hsl(var(--chart-3))"

    return { strokeDasharray, strokeDashoffset, color }
  }, [value, min, max])

  return (
    <div className={`relative ${className}`} style={{ width: size, height: size * 0.6 }}>
      <svg width={size} height={size * 0.6} viewBox={`0 0 ${size} ${size * 0.6}`}>
        {/* Background arc */}
        <path
          d={`M ${size * 0.15} ${size * 0.5} A 70 70 0 0 1 ${size * 0.85} ${size * 0.5}`}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth="12"
          strokeLinecap="round"
        />

        {/* Progress arc */}
        <path
          d={`M ${size * 0.15} ${size * 0.5} A 70 70 0 0 1 ${size * 0.85} ${size * 0.5}`}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-1000 ease-out"
        />

        {/* Center value */}
        <text x={size / 2} y={size * 0.4} textAnchor="middle" className="text-3xl font-bold fill-foreground">
          {value}
        </text>
      </svg>

      {/* Labels */}
      <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-muted-foreground px-4">
        <span>Slow</span>
        <span className="font-medium text-foreground">Conversational</span>
        <span>Quick</span>
      </div>
    </div>
  )
}
