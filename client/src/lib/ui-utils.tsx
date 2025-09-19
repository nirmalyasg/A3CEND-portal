// Shared UI utility functions for development plans

// Status badge color mapping with gradients
export const getStatusColor = (status: string) => {
  switch (status) {
    case "draft":
      return "bg-gradient-to-r from-slate-500 to-slate-600";
    case "in_progress":
      return "bg-gradient-to-r from-blue-500 to-indigo-600";
    case "completed":
      return "bg-gradient-to-r from-green-500 to-emerald-600";
    case "not_started":
      return "bg-gradient-to-r from-slate-400 to-slate-500";
    default:
      return "bg-gradient-to-r from-slate-400 to-slate-500";
  }
};

// Priority badge color mapping with gradients
export const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "low":
      return "bg-gradient-to-r from-slate-500 to-slate-600";
    case "medium":
      return "bg-gradient-to-r from-amber-500 to-orange-600";
    case "high":
      return "bg-gradient-to-r from-red-500 to-rose-600";
    default:
      return "bg-gradient-to-r from-slate-400 to-slate-500";
  }
};

// Enhanced circular progress component
export const CircularProgress = ({ progress, size = 80, status }: { progress: number; size?: number; status?: string }) => {
  const radius = (size - 8) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDasharray = `${(progress / 100) * circumference} ${circumference}`;

  // Dynamic colors based on progress and status
  const getProgressColor = () => {
    if (status === 'completed') return '#10b981'; // emerald-500
    if (progress >= 75) return '#3b82f6'; // blue-500
    if (progress >= 50) return '#f59e0b'; // amber-500
    if (progress >= 25) return '#ef4444'; // red-500
    return '#6b7280'; // gray-500
  };

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        className="transform -rotate-90"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#f1f5f9"
          strokeWidth="4"
          fill="transparent"
        />
        {/* Progress circle with gradient */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={getProgressColor()}
          strokeWidth="4"
          fill="transparent"
          strokeDasharray={strokeDasharray}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
          style={{
            filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1))'
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold text-slate-700">{progress}%</span>
        {status && (
          <span className="text-xs text-slate-500 capitalize">
            {status.replace('_', ' ')}
          </span>
        )}
      </div>
    </div>
  );
};