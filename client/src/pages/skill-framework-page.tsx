import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";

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

interface SkillDetails {
  skillName: string;
  skillDefinition: string;
  competencyName: string;
  roleName: string;
  proficiencyLevel: string;
  assessmentCriteria: string;
}

export default function SkillFrameworkPage() {
  const [selectedDepartment, setSelectedDepartment] = useState<string>();
  const [selectedSkill, setSelectedSkill] = useState<SkillDetails | null>(null);

  // Initialize data
  const { isLoading: isInitializing } = useQuery({
    queryKey: ['/api/skill-framework/initialize'],
  });

  const { data: departments, isLoading: loadingDepartments } = useQuery<Department[]>({
    queryKey: ['/api/skill-framework/departments'],
    enabled: !isInitializing,
  });

  const { data: framework, isLoading: loadingFramework } = useQuery<SkillFramework[]>({
    queryKey: [`/api/skill-framework/departments/${selectedDepartment}/framework`],
    enabled: !!selectedDepartment && !isInitializing,
  });

  if (isInitializing || loadingDepartments) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const handleSkillClick = (skill: SkillDetails) => {
    setSelectedSkill(skill);
  };

  // Group skills by competency area
  const skillsByCompetency = framework?.reduce((acc: Record<string, SkillDetails[]>, item) => {
    if (!acc[item.competencyName]) {
      acc[item.competencyName] = [];
    }

    // Only add unique skills (avoid duplicates)
    const skillExists = acc[item.competencyName].some(s => s.skillName === item.skillName);
    if (!skillExists) {
      acc[item.competencyName].push({
        skillName: item.skillName,
        skillDefinition: item.skillDefinition,
        competencyName: item.competencyName,
        roleName: item.roleName,
        proficiencyLevel: item.proficiencyLevel,
        assessmentCriteria: item.assessmentCriteria,
      });
    }
    return acc;
  }, {});

  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-3xl font-bold">Skill Framework</h1>

      <div className="w-full max-w-xs">
        <Select 
          onValueChange={(value) => {
            console.log('Selected department:', value);
            setSelectedDepartment(value);
          }} 
          value={selectedDepartment}
        >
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
      ) : skillsByCompetency ? (
        <div className="space-y-8">
          {Object.entries(skillsByCompetency).map(([competency, skills]) => (
            <div key={competency} className="space-y-4">
              <h2 className="text-2xl font-semibold">{competency}</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {skills.map((skill) => (
                  <Card 
                    key={`${skill.skillName}-${skill.roleName}`}
                    className="cursor-pointer hover:bg-accent/50 transition-colors"
                    onClick={() => handleSkillClick(skill)}
                  >
                    <CardHeader>
                      <CardTitle className="text-lg">{skill.skillName}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {skill.skillDefinition}
                      </p>
                      <p className="text-sm mt-2">
                        <span className="font-medium">Level:</span> {skill.proficiencyLevel}
                      </p>
                      <p className="text-sm mt-1">
                        <span className="font-medium">Role:</span> {skill.roleName}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <Dialog open={!!selectedSkill} onOpenChange={() => setSelectedSkill(null)}>
        {selectedSkill && (
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedSkill.skillName}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold">Definition</h3>
                <p className="text-muted-foreground">{selectedSkill.skillDefinition}</p>
              </div>
              <div>
                <h3 className="font-semibold">Competency Area</h3>
                <p className="text-muted-foreground">{selectedSkill.competencyName}</p>
              </div>
              <div>
                <h3 className="font-semibold">Role</h3>
                <p className="text-muted-foreground">{selectedSkill.roleName}</p>
              </div>
              <div>
                <h3 className="font-semibold">Proficiency Level</h3>
                <p className="text-muted-foreground">{selectedSkill.proficiencyLevel}</p>
              </div>
              <div>
                <h3 className="font-semibold">Assessment Criteria</h3>
                <p className="text-muted-foreground">{selectedSkill.assessmentCriteria}</p>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}