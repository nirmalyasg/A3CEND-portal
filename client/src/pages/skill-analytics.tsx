import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Users, AlertTriangle, CheckCircle2, BookOpen, Target, ArrowRight } from "lucide-react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/use-auth";

interface SkillCoverage {
  skillId: number;
  name: string;
  peopleCount: number;
  status: 'critical' | 'limited' | 'covered';
  category: string;
}

interface SkillGapAnalysis {
  gaps: string[];
  analysis: string;
  recommendations: string[];
}

interface SkillCoverageResponse {
  criticalGaps: number;
  limitedCoverage: number;
  wellCovered: number;
  details: SkillCoverage[];
}

interface ApiResponse {
  success: boolean;
  data?: SkillGapAnalysis;
  error?: string;
  details?: string;
}

const getStatusColor = (status: 'critical' | 'limited' | 'covered') => {
  switch (status) {
    case 'critical':
      return 'text-destructive';
    case 'limited':
      return 'text-yellow-500';
    case 'covered':
      return 'text-green-500';
  }
};

const getStatusIcon = (status: 'critical' | 'limited' | 'covered') => {
  switch (status) {
    case 'critical':
      return <AlertTriangle className="h-4 w-4 text-destructive" />;
    case 'limited':
      return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    case 'covered':
      return <CheckCircle2 className="h-4 w-4 text-green-500" />;
  }
};

export default function SkillAnalyticsPage() {
  const { user } = useAuth();

  // Admin view - organization-wide skill coverage
  const { data: coverage, isLoading: loadingCoverage } = useQuery<SkillCoverageResponse>({
    queryKey: ['/api/analytics/skill-coverage'],
    enabled: user?.isAdmin,
  });

  // User view - personal skill gap analysis
  const { data: response, isLoading: loadingGapAnalysis, error } = useQuery<ApiResponse>({
    queryKey: [`/api/analytics/users/${user?.id}/skill-gap-analysis`],
    enabled: !!user?.id,
  });

  console.log('Gap Analysis Query:', {
    userId: user?.id,
    loading: loadingGapAnalysis,
    error,
    response
  });

  if (loadingCoverage || loadingGapAnalysis) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </ModernDashboardLayout>
    );
  }

  // Render admin view
  if (user?.isAdmin && coverage) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-6 space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Organization Skill Coverage</h1>
            <p className="text-muted-foreground mt-2">
              Analyze skill coverage and identify gaps across the organization
            </p>
          </div>

          {/* Stats Overview */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="bg-red-50 dark:bg-red-950/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Critical Gaps</CardTitle>
                <AlertTriangle className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{coverage.criticalGaps}</div>
                <p className="text-xs text-muted-foreground">Skills with no coverage</p>
              </CardContent>
            </Card>

            <Card className="bg-yellow-50 dark:bg-yellow-950/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Limited Coverage</CardTitle>
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{coverage.limitedCoverage}</div>
                <p className="text-xs text-muted-foreground">Skills needing attention</p>
              </CardContent>
            </Card>

            <Card className="bg-green-50 dark:bg-green-950/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Well Covered</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{coverage.wellCovered}</div>
                <p className="text-xs text-muted-foreground">Skills with good coverage</p>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Skill Coverage */}
          <Card>
            <CardHeader>
              <CardTitle>Skill Coverage Details</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px] pr-4">
                <div className="space-y-4">
                  {coverage.details.map((skill) => (
                    <div
                      key={skill.skillId}
                      className="p-4 rounded-lg border bg-card"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(skill.status)}
                          <h3 className="font-semibold">{skill.name}</h3>
                        </div>
                        <Badge variant="outline">{skill.category}</Badge>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">
                            {skill.peopleCount} {skill.peopleCount === 1 ? 'person' : 'people'}
                          </span>
                        </div>
                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm">Coverage</span>
                            <span className="text-sm">{skill.peopleCount} employees</span>
                          </div>
                          <Progress
                            value={skill.peopleCount > 0 ? Math.min((skill.peopleCount / 5) * 100, 100) : 0}
                            className={getStatusColor(skill.status)}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  // If there's an error, display it
  if (error || (response && !response.success)) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-6">
          <Card>
            <CardContent className="py-8">
              <div className="text-center space-y-4">
                <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
                <p className="text-destructive font-semibold">Error loading skill analysis</p>
                <p className="text-muted-foreground">
                  {response?.error || (error instanceof Error ? error.message : 'Failed to load skill analysis')}
                </p>
                {response?.details && (
                  <p className="text-sm text-muted-foreground">{response.details}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  const gapAnalysis = response?.data;

  // Render user view
  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Your Skill Analysis</h1>
          <p className="text-muted-foreground mt-2">
            Review your skill gaps and get personalized recommendations
          </p>
        </div>

        {gapAnalysis ? (
          <>
            {/* Skill Gaps Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Identified Skill Gaps
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {gapAnalysis.gaps.map((gap, index) => (
                    <div key={index} className="flex items-center gap-2 text-muted-foreground">
                      <ArrowRight className="h-4 w-4 flex-shrink-0" />
                      <span>{gap}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Analysis Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Detailed Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground whitespace-pre-line">
                  {gapAnalysis.analysis}
                </p>
              </CardContent>
            </Card>

            {/* Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle>Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {gapAnalysis.recommendations.map((recommendation, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <div className="bg-primary/10 rounded-full p-1 mt-0.5">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                      </div>
                      <p className="text-muted-foreground">{recommendation}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="py-8">
              <div className="text-center space-y-4">
                <p className="text-muted-foreground">
                  {user?.id ?
                    'Processing your skill analysis...' :
                    'Upload your resume in the Skills page to get a personalized skill gap analysis'
                  }
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </ModernDashboardLayout>
  );
}