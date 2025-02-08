import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

interface SkillFramework {
  id: number;
  departmentName: string;
  roleName: string;
  competencyName: string;
  skillName: string;
  skillDefinition: string;
  proficiencyLevel: string;
  assessmentCriteria: string;
}

interface Department {
  id: number;
  name: string;
}

export default function SkillFrameworkPage() {
  const [selectedDepartment, setSelectedDepartment] = useState<string>();

  const { data: departments, isLoading: loadingDepartments } = useQuery<Department[]>({
    queryKey: ['/api/skill-framework/departments'],
  });

  const { data: framework, isLoading: loadingFramework } = useQuery<SkillFramework[]>({
    queryKey: ['/api/skill-framework/departments', selectedDepartment, 'framework'],
    enabled: !!selectedDepartment,
  });

  if (loadingDepartments) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-3xl font-bold">Skill Framework</h1>

      <div className="w-full max-w-xs">
        <Select onValueChange={setSelectedDepartment} value={selectedDepartment}>
          <SelectTrigger>
            <SelectValue placeholder="Select department" />
          </SelectTrigger>
          <SelectContent>
            {departments?.map((dept) => (
              <SelectItem key={dept.id} value={dept.id.toString()}>
                {dept.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loadingFramework ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : framework ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Object.entries(
            framework.reduce((acc: Record<string, any>, item: SkillFramework) => {
              const role = item.roleName;
              if (!acc[role]) {
                acc[role] = {
                  competencies: new Set<string>(),
                  skills: new Map<string, {
                    definition: string;
                    proficiencyLevel: string;
                    assessmentCriteria: string;
                  }>(),
                };
              }
              acc[role].competencies.add(item.competencyName);
              acc[role].skills.set(item.skillName, {
                definition: item.skillDefinition,
                proficiencyLevel: item.proficiencyLevel,
                assessmentCriteria: item.assessmentCriteria,
              });
              return acc;
            }, {})
          ).map(([role, data]: [string, any]) => (
            <Card key={role} className="h-full">
              <CardHeader>
                <CardTitle>{role}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Competency Areas</h3>
                  <ul className="list-disc list-inside">
                    {[...data.competencies].map((comp: string) => (
                      <li key={comp}>{comp}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Skills</h3>
                  <ul className="space-y-2">
                    {[...data.skills.entries()].map(([skill, info]: [string, any]) => (
                      <li key={skill} className="border-b pb-2">
                        <p className="font-medium">{skill}</p>
                        <p className="text-sm text-muted-foreground">{info.definition}</p>
                        <p className="text-sm mt-1">
                          <span className="font-medium">Level:</span> {info.proficiencyLevel}
                        </p>
                        <p className="text-sm mt-1">
                          <span className="font-medium">Assessment:</span> {info.assessmentCriteria}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}