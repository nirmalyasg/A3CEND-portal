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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/layout/dashboard-layout";

type SkillGapAnalysis = {
  departmentName: string;
  roleName: string;
  skillName: string;
  proficiencyLevel: string;
  totalEmployees: number;
  skillCount: number;
  status: 'red' | 'yellow' | 'green';
  percentage: number;
  assessmentCriteria: string;
};

export default function SkillAnalyticsPage() {
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  const { data: skillGaps, isLoading } = useQuery<SkillGapAnalysis[]>({
    queryKey: ['/api/skill-gaps'],
  });

  const departments = Array.from(new Set(skillGaps?.map(gap => gap.departmentName) || []));
  const roles = Array.from(
    new Set(
      skillGaps
        ?.filter(gap => !selectedDepartment || gap.departmentName === selectedDepartment)
        .map(gap => gap.roleName) || []
    )
  );

  const filteredGaps = skillGaps?.filter(gap => 
    (!selectedDepartment || gap.departmentName === selectedDepartment) &&
    (!selectedRole || gap.roleName === selectedRole)
  );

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
    <DashboardLayout>
      <div className="container py-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Skill Gap Analytics</h1>
            <p className="text-muted-foreground mt-2">
              Analyze skill coverage and gaps across departments and roles
            </p>
          </div>
        </div>

        <div className="flex gap-4 mb-6">
          <Select
            value={selectedDepartment || ""}
            onValueChange={(value) => {
              setSelectedDepartment(value);
              setSelectedRole(null);
            }}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Departments</SelectItem>
              {departments.map((dept) => (
                <SelectItem key={dept} value={dept}>
                  {dept}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedDepartment && (
            <Select
              value={selectedRole || ""}
              onValueChange={(value) => setSelectedRole(value)}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Roles</SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <Card className="p-6">
          <ScrollArea className="h-[calc(100vh-16rem)]">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Skill Coverage Analysis</h2>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Department</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Skill</TableHead>
                      <TableHead>Required Level</TableHead>
                      <TableHead>Coverage Status</TableHead>
                      <TableHead>Coverage</TableHead>
                      <TableHead>Assessment Criteria</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i}>
                          <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                        </TableRow>
                      ))
                    ) : (
                      filteredGaps?.map((gap, i) => (
                        <TableRow key={i}>
                          <TableCell>{gap.departmentName}</TableCell>
                          <TableCell>{gap.roleName}</TableCell>
                          <TableCell className="font-medium">{gap.skillName}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{gap.proficiencyLevel}</Badge>
                          </TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(gap.status)}`}>
                              {getStatusText(gap.status)}
                            </span>
                          </TableCell>
                          <TableCell>{gap.skillCount} / {gap.totalEmployees} ({gap.percentage}%)</TableCell>
                          <TableCell className="max-w-md">
                            <p className="text-sm text-muted-foreground truncate" title={gap.assessmentCriteria}>
                              {gap.assessmentCriteria}
                            </p>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </ScrollArea>
        </Card>
      </div>
    </DashboardLayout>
  );
}