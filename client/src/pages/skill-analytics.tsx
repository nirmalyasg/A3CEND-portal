import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Users, AlertTriangle, CheckCircle2 } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Progress } from "@/components/ui/progress";

interface SkillCoverage {
  skillId: number;
  skillName: string;
  skillCategory: string;
  totalEmployees: number;
  coverage: number;
  status: 'red' | 'yellow' | 'green';
}

const getSkillStatus = (coverage: number): 'red' | 'yellow' | 'green' => {
  if (coverage === 0) return 'red';
  if (coverage < 30) return 'yellow';
  return 'green';
};

const getStatusIcon = (status: 'red' | 'yellow' | 'green') => {
  switch (status) {
    case 'red':
      return <AlertTriangle className="h-4 w-4 text-destructive" />;
    case 'yellow':
      return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    case 'green':
      return <CheckCircle2 className="h-4 w-4 text-green-500" />;
  }
};

export default function SkillAnalyticsPage() {
  // Fetch skill coverage data
  const { data: skillCoverage, isLoading } = useQuery<SkillCoverage[]>({
    queryKey: ['/api/analytics/skill-coverage'],
  });

  // Calculate overall statistics
  const stats = skillCoverage?.reduce(
    (acc, curr) => {
      acc[curr.status]++;
      return acc;
    },
    { red: 0, yellow: 0, green: 0 }
  );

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
              <div className="text-2xl font-bold">{stats?.red || 0}</div>
              <p className="text-xs text-muted-foreground">Skills with no coverage</p>
            </CardContent>
          </Card>

          <Card className="bg-yellow-50 dark:bg-yellow-950/10">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Limited Coverage</CardTitle>
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.yellow || 0}</div>
              <p className="text-xs text-muted-foreground">Skills needing attention</p>
            </CardContent>
          </Card>

          <Card className="bg-green-50 dark:bg-green-950/10">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Well Covered</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.green || 0}</div>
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
                {skillCoverage?.map((skill) => (
                  <div
                    key={skill.skillId}
                    className="p-4 rounded-lg border bg-card"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(skill.status)}
                        <h3 className="font-semibold">{skill.skillName}</h3>
                      </div>
                      <Badge variant="outline">{skill.skillCategory}</Badge>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {skill.totalEmployees} employees
                        </span>
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">Coverage</span>
                          <span className="text-sm">{skill.coverage}%</span>
                        </div>
                        <Progress 
                          value={skill.coverage} 
                          className={
                            skill.status === 'red' 
                              ? 'text-destructive' 
                              : skill.status === 'yellow' 
                                ? 'text-yellow-500' 
                                : 'text-green-500'
                          }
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
