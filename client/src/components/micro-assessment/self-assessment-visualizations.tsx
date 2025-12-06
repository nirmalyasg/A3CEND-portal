import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Brain, 
  Target, 
  TrendingUp, 
  Star, 
  Shield, 
  Lightbulb,
  Sparkles,
  Award
} from "lucide-react";

interface DimensionScore {
  score: number;
  level: string;
  interpretation: string;
  rawScore?: number;
}

interface ProfileArchetype {
  name: string;
  description: string;
  matchConfidence: number;
}

interface SelfAssessmentAnalysis {
  dimensionScores: { [dimensionId: string]: DimensionScore };
  profileArchetype: ProfileArchetype;
  overallScore: number;
  insights: string[];
  strengths: string[];
  growthAreas: string[];
  recommendations: string[];
}

interface Dimension {
  id: string;
  name: string;
  description: string;
  weight: number;
}

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00C49F', '#FFBB28', '#FF8042', '#0088FE'];

const LEVEL_COLORS: Record<string, string> = {
  'Low': '#ef4444',
  'Moderate': '#f59e0b',
  'High': '#22c55e',
};

const PROFILE_ICONS: Record<string, any> = {
  'shield': Shield,
  'star': Star,
  'lightbulb': Lightbulb,
  'sparkles': Sparkles,
  'award': Award,
  'target': Target,
  'brain': Brain,
};

export function DimensionRadarChart({ 
  analysis, 
  dimensions 
}: { 
  analysis: SelfAssessmentAnalysis;
  dimensions?: Dimension[];
}) {
  const radarData = Object.entries(analysis.dimensionScores).map(([id, score]) => {
    const dimension = dimensions?.find(d => d.id === id);
    return {
      dimension: dimension?.name || id,
      score: score.score,
      fullMark: 5,
    };
  });

  if (radarData.length < 3) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Dimension Scores
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            Radar chart requires at least 3 dimensions. Showing bar chart instead.
          </p>
          <DimensionBarChart analysis={analysis} dimensions={dimensions} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2" data-testid="text-radar-title">
          <Target className="h-5 w-5" />
          Dimension Profile
        </CardTitle>
        <CardDescription>
          Visual representation of your scores across all dimensions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <RadarChart data={radarData}>
            <PolarGrid />
            <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 12 }} />
            <PolarRadiusAxis angle={30} domain={[0, 5]} tick={{ fontSize: 10 }} />
            <Radar
              name="Your Score"
              dataKey="score"
              stroke="#8884d8"
              fill="#8884d8"
              fillOpacity={0.6}
            />
            <Tooltip />
          </RadarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function DimensionBarChart({ 
  analysis, 
  dimensions 
}: { 
  analysis: SelfAssessmentAnalysis;
  dimensions?: Dimension[];
}) {
  const barData = Object.entries(analysis.dimensionScores).map(([id, score]) => {
    const dimension = dimensions?.find(d => d.id === id);
    return {
      id,
      name: dimension?.name || id,
      score: score.score,
      level: score.level,
      interpretation: score.interpretation,
    };
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2" data-testid="text-bar-title">
          <TrendingUp className="h-5 w-5" />
          Dimension Scores
        </CardTitle>
        <CardDescription>
          Individual scores for each assessment dimension
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={barData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" domain={[0, 5]} />
            <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
            <Tooltip 
              formatter={(value: number, name: string, props: any) => [
                `${value.toFixed(2)} - ${props.payload.level}`,
                'Score'
              ]}
            />
            <Bar dataKey="score" radius={[0, 4, 4, 0]}>
              {barData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={LEVEL_COLORS[entry.level] || COLORS[index % COLORS.length]} 
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function ProfileArchetypeCard({ 
  profile,
  icon
}: { 
  profile: ProfileArchetype;
  icon?: string;
}) {
  const IconComponent = icon ? PROFILE_ICONS[icon] || Award : Award;

  return (
    <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2" data-testid="text-profile-title">
          <IconComponent className="h-6 w-6 text-primary" />
          Your Profile
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/20 mb-4">
            <IconComponent className="h-10 w-10 text-primary" />
          </div>
          <h3 className="text-2xl font-bold text-primary" data-testid="text-profile-name">
            {profile.name}
          </h3>
          <p className="text-muted-foreground mt-2" data-testid="text-profile-description">
            {profile.description}
          </p>
        </div>
        <div className="pt-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-muted-foreground">Match Confidence</span>
            <span className="font-medium">{profile.matchConfidence}%</span>
          </div>
          <Progress value={profile.matchConfidence} className="h-2" />
        </div>
      </CardContent>
    </Card>
  );
}

export function OverallScoreCard({ 
  overallScore,
  maxScore = 5
}: { 
  overallScore: number;
  maxScore?: number;
}) {
  const percentage = (overallScore / maxScore) * 100;
  const level = overallScore >= 4 ? 'High' : overallScore >= 2.5 ? 'Moderate' : 'Low';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2" data-testid="text-overall-title">
          <Sparkles className="h-5 w-5" />
          Overall Score
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div className="text-5xl font-bold" data-testid="text-overall-score">
            {overallScore.toFixed(1)}
            <span className="text-2xl text-muted-foreground">/{maxScore}</span>
          </div>
          <Badge 
            variant={level === 'High' ? 'default' : level === 'Moderate' ? 'secondary' : 'destructive'}
            className="mt-2"
          >
            {level}
          </Badge>
        </div>
        <Progress value={percentage} className="h-3" />
      </CardContent>
    </Card>
  );
}

export function DimensionDetailsList({ 
  analysis, 
  dimensions 
}: { 
  analysis: SelfAssessmentAnalysis;
  dimensions?: Dimension[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5" />
          Dimension Details
        </CardTitle>
        <CardDescription>
          Detailed breakdown of each dimension score and interpretation
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {Object.entries(analysis.dimensionScores).map(([id, score]) => {
            const dimension = dimensions?.find(d => d.id === id);
            const percentage = (score.score / 5) * 100;
            
            return (
              <div key={id} className="border rounded-lg p-4" data-testid={`card-dimension-${id}`}>
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-medium">{dimension?.name || id}</h4>
                    {dimension?.description && (
                      <p className="text-sm text-muted-foreground">{dimension.description}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-bold">{score.score.toFixed(1)}</span>
                    <span className="text-muted-foreground">/5</span>
                  </div>
                </div>
                <Progress value={percentage} className="h-2 mb-2" />
                <div className="flex justify-between items-center">
                  <Badge 
                    variant={score.level === 'High' ? 'default' : score.level === 'Moderate' ? 'secondary' : 'destructive'}
                  >
                    {score.level}
                  </Badge>
                  <span className="text-sm text-muted-foreground">{score.interpretation}</span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export function InsightsCard({ 
  title,
  items,
  icon: Icon,
  variant = 'default'
}: { 
  title: string;
  items: string[];
  icon: any;
  variant?: 'default' | 'success' | 'warning';
}) {
  if (!items || items.length === 0) return null;

  const bgClass = variant === 'success' 
    ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800'
    : variant === 'warning'
    ? 'bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800'
    : '';

  return (
    <Card className={bgClass}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Icon className="h-5 w-5" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li key={index} className="flex items-start gap-2" data-testid={`text-${title.toLowerCase().replace(/\s/g, '-')}-${index}`}>
              <span className="text-primary mt-1">•</span>
              <span className="text-sm">{item}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
