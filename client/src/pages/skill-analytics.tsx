import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Users, AlertTriangle, CheckCircle2 } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Progress } from "@/components/ui/progress";

interface SkillCoverage {
  skillId: number;
  name: string;
  peopleCount: number;
  status: 'critical' | 'limited' | 'covered';
  category: string;
}

interface SkillCoverageResponse {
  criticalGaps: number;
  limitedCoverage: number;
  wellCovered: number;
  details: SkillCoverage[];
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
  const { data: coverage, isLoading } = useQuery<SkillCoverageResponse>({
    queryKey: ['/api/analytics/skill-coverage'],
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Skill Gap Analysis</h1>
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
              <div className="text-2xl font-bold">{coverage?.criticalGaps || 0}</div>
              <p className="text-xs text-muted-foreground">Skills with no coverage</p>
            </CardContent>
          </Card>

          <Card className="bg-yellow-50 dark:bg-yellow-950/10">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Limited Coverage</CardTitle>
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{coverage?.limitedCoverage || 0}</div>
              <p className="text-xs text-muted-foreground">Skills needing attention</p>
            </CardContent>
          </Card>

          <Card className="bg-green-50 dark:bg-green-950/10">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Well Covered</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{coverage?.wellCovered || 0}</div>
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
                {coverage?.details.map((skill) => (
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
    </DashboardLayout>
  );
}