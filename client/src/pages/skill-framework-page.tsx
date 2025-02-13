import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useToast } from "@/hooks/use-toast";

interface DetailedSkill {
  id: number;
  name: string;
  description: string;
  proficiencyLevels: {
    foundational: string;
    intermediate: string;
    advanced: string;
    transformative: string;
  };
  assessmentCriteria: {
    foundational: string[];
    intermediate: string[];
    advanced: string[];
    transformative: string[];
  };
}

interface SkillFramework {
  department: {
    id: number;
    name: string;
  };
  role: {
    id: number;
    name: string;
  };
  competencyArea: {
    id: number;
    name: string;
  };
  skill: {
    id: number;
    name: string;
    definition: string;
    detailedSkills: DetailedSkill[];
  };
  proficiencyLevel: string;
  assessmentCriteria: string;
}

export default function SkillFrameworkPage() {
  const { toast } = useToast();
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [selectedCompetencyArea, setSelectedCompetencyArea] = useState<string | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<SkillFramework | null>(null);

  const { data: framework, isLoading: loadingFramework, error } = useQuery<SkillFramework[], Error>({
    queryKey: ['/api/skill-framework/complete'],
    retry: 1,
    onError: (error) => {
      toast({
        title: "Error loading skills framework",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (loadingFramework) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !framework) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6 space-y-6">
          <h1 className="text-3xl font-bold">Skill Framework</h1>
          <div className="text-red-500">
            Failed to load skill framework data. Please try again later.
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const departments = Array.from(new Set(framework?.map(f => f.department.name) || []));

  const roles = Array.from(
    new Set(
      framework
        ?.filter(f => f.department.name === selectedDepartment)
        .map(f => f.role.name) || []
    )
  );

  const competencyAreas = Array.from(
    new Set(
      framework
        ?.filter(f =>
          f.department.name === selectedDepartment &&
          f.role.name === selectedRole
        )
        .map(f => f.competencyArea.name) || []
    )
  );

  const skills = framework?.filter(
    f =>
      f.department.name === selectedDepartment &&
      f.role.name === selectedRole &&
      f.competencyArea.name === selectedCompetencyArea
  ) || [];

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        <h1 className="text-3xl font-bold">Skill Framework</h1>
        <p className="text-muted-foreground">
          View and manage skills across different departments and roles
        </p>

        <div className="flex gap-4">
          <div className="w-[200px]">
            <Select
              value={selectedDepartment || ""}
              onValueChange={(value) => {
                setSelectedDepartment(value);
                setSelectedRole(null);
                setSelectedCompetencyArea(null);
                setSelectedSkill(null);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Department" />
              </SelectTrigger>
              <SelectContent>
                {departments.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedDepartment && (
            <div className="w-[200px]">
              <Select
                value={selectedRole || ""}
                onValueChange={(value) => {
                  setSelectedRole(value);
                  setSelectedCompetencyArea(null);
                  setSelectedSkill(null);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {selectedRole && (
            <div className="w-[200px]">
              <Select
                value={selectedCompetencyArea || ""}
                onValueChange={(value) => {
                  setSelectedCompetencyArea(value);
                  setSelectedSkill(null);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Competency Area" />
                </SelectTrigger>
                <SelectContent>
                  {competencyAreas.map((area) => (
                    <SelectItem key={area} value={area}>
                      {area}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {selectedCompetencyArea && (
          <ScrollArea className="h-[calc(100vh-16rem)]">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {skills.map((skill) => (
                <Card
                  key={`${skill.skill.id}-${skill.competencyArea.id}`}
                  className="p-4 hover:bg-accent/50 cursor-pointer transition-colors"
                  onClick={() => setSelectedSkill(skill)}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">{skill.skill.name}</h3>
                      <Badge>{skill.proficiencyLevel}</Badge>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{skill.skill.definition}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}

        {selectedSkill && (
          <Card className="p-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold">{selectedSkill.skill.name}</h3>
                <p className="text-sm text-muted-foreground">{selectedSkill.skill.definition}</p>
              </div>
              <div className="grid gap-4">
                <div className="col-span-2">
                  <h4 className="font-medium mb-2">Detailed Skills</h4>
                  <div className="grid gap-4 md:grid-cols-2">
                    {selectedSkill.skill.detailedSkills.map((detailedSkill) => (
                      <Card key={detailedSkill.id} className="p-4">
                        <div className="space-y-2">
                          <h5 className="font-medium">{detailedSkill.name}</h5>
                          <p className="text-sm text-muted-foreground">{detailedSkill.description}</p>
                          <div className="space-y-2">
                            <h6 className="text-sm font-medium">Proficiency Levels</h6>
                            <div className="space-y-1">
                              {Object.entries(detailedSkill.proficiencyLevels).map(([level, description]) => (
                                <div key={level} className="text-sm">
                                  <span className="font-medium capitalize">{level}:</span> {description}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}