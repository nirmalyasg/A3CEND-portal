import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

type SkillGapAnalysis = {
  skillName: string;
  totalEmployees: number;
  skillCount: number;
  status: 'red' | 'yellow' | 'green';
  percentage: number;
};

export default function SkillAnalyticsPage() {
  const { data: skillGaps, isLoading } = useQuery<SkillGapAnalysis[]>({
    queryKey: ['/api/skill-gaps'],
    queryFn: async () => {
      const response = await fetch('/api/skill-gaps');
      if (!response.ok) {
        throw new Error('Failed to fetch skill gaps');
      }
      return response.json();
    }
  });

  const getStatusColor = (status: 'red' | 'yellow' | 'green') => {
    switch (status) {
      case 'red':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'yellow':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'green':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
    }
  };

  const getStatusText = (status: 'red' | 'yellow' | 'green') => {
    switch (status) {
      case 'red':
        return 'Critical Gap';
      case 'yellow':
        return 'Potential Gap';
      case 'green':
        return 'Well Covered';
    }
  };

  return (
    <div className="container py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Skill Gap Analytics</h1>
      </div>

      <Card className="p-6">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Organization Skill Coverage</h2>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Skill</TableHead>
                  <TableHead>Coverage Status</TableHead>
                  <TableHead>Employees with Skill</TableHead>
                  <TableHead>Coverage Percentage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[50px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                    </TableRow>
                  ))
                ) : (
                  skillGaps?.map((gap, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{gap.skillName}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(gap.status)}`}>
                          {getStatusText(gap.status)}
                        </span>
                      </TableCell>
                      <TableCell>{gap.skillCount} / {gap.totalEmployees}</TableCell>
                      <TableCell>{gap.percentage}%</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </Card>
    </div>
  );
}