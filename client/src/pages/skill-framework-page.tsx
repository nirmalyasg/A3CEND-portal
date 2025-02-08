import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/layout/dashboard-layout";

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

type GroupedFramework = {
  [department: string]: {
    [role: string]: {
      [competency: string]: SkillDetails[];
    };
  };
};

export default function SkillFrameworkPage() {
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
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
    queryKey: ['/api/skill-framework/complete'],
    enabled: !isInitializing,
  });

  if (isInitializing || loadingDepartments || loadingFramework) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  // Group the framework data hierarchically
  const groupedFramework = framework?.reduce((acc: GroupedFramework, item) => {
    if (!acc[item.departmentName]) {
      acc[item.departmentName] = {};
    }
    if (!acc[item.departmentName][item.roleName]) {
      acc[item.departmentName][item.roleName] = {};
    }
    if (!acc[item.departmentName][item.roleName][item.competencyName]) {
      acc[item.departmentName][item.roleName][item.competencyName] = [];
    }

    // Only add unique skills
    const skillExists = acc[item.departmentName][item.roleName][item.competencyName]
      .some(s => s.skillName === item.skillName);

    if (!skillExists) {
      acc[item.departmentName][item.roleName][item.competencyName].push({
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

  const handleSkillClick = (skill: SkillDetails) => {
    setSelectedSkill(skill);
  };

  const filteredFramework = selectedDepartment === "all"
    ? groupedFramework
    : { 
        [departments?.find(d => d.id.toString() === selectedDepartment)?.name || '']: 
        groupedFramework?.[departments?.find(d => d.id.toString() === selectedDepartment)?.name || ''] 
      };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        <h1 className="text-3xl font-bold">Skill Framework</h1>

        <div className="w-full max-w-xs">
          <Select
            value={selectedDepartment}
            onValueChange={setSelectedDepartment}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments?.map((dept) => (
                <SelectItem key={dept.id} value={dept.id.toString()}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <ScrollArea className="h-[calc(100vh-14rem)] pr-4">
          <Accordion type="multiple" className="space-y-4">
            {filteredFramework && Object.entries(filteredFramework).map(([department, roles]) => (
              <AccordionItem key={department} value={department} className="border rounded-lg px-4">
                <AccordionTrigger className="text-xl font-semibold hover:no-underline">
                  {department}
                </AccordionTrigger>
                <AccordionContent>
                  <Accordion type="multiple" className="pl-4">
                    {Object.entries(roles || {}).map(([role, competencies]) => (
                      <AccordionItem key={role} value={`${department}-${role}`} className="border-l">
                        <AccordionTrigger className="text-lg hover:no-underline">
                          {role}
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="space-y-4 pl-4">
                            {Object.entries(competencies).map(([competency, skills]) => (
                              <div key={competency} className="border-l pl-4">
                                <h3 className="text-md font-medium mb-2">{competency}</h3>
                                <div className="grid gap-2">
                                  {skills.map((skill) => (
                                    <Card
                                      key={`${skill.skillName}-${skill.roleName}`}
                                      className="p-3 cursor-pointer hover:bg-accent/50 transition-colors"
                                      onClick={() => handleSkillClick(skill)}
                                    >
                                      <div className="flex justify-between items-start">
                                        <div>
                                          <p className="font-medium">{skill.skillName}</p>
                                          <p className="text-sm text-muted-foreground line-clamp-2">
                                            {skill.skillDefinition}
                                          </p>
                                        </div>
                                        <Badge variant="secondary">
                                          {skill.proficiencyLevel}
                                        </Badge>
                                      </div>
                                    </Card>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </ScrollArea>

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
    </DashboardLayout>
  );
}