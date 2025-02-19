import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import DashboardLayout from "@/components/layout/dashboard-layout";

interface Skill {
  id: number;
  name: string;
  description: string;
  definition: string;
  competencyArea: string;
}

function SkillManagementPage() {
  // Simplified query to fetch skills
  const { data: response, isLoading: loadingSkills } = useQuery({
    queryKey: ['/api/skill-framework/skills'],
  });

  const skills: Skill[] = response?.data || [];

  if (loadingSkills) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex justify-between items-center">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold">Skill Management</h1>
            <p className="text-sm text-muted-foreground">
              View all skills in the system
            </p>
          </div>
        </div>

        <ScrollArea className="h-[calc(100vh-14rem)]">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {skills.map((skill) => (
              <Card key={skill.id} className="p-4">
                <div className="flex justify-between items-start">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{skill.name}</h3>
                      <Badge variant="outline">{skill.competencyArea}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {skill.description}
                    </p>
                    <div className="text-sm">
                      <p className="font-medium mb-1">Definition:</p>
                      <p className="text-muted-foreground">{skill.definition}</p>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </ScrollArea>
      </div>
    </DashboardLayout>
  );
}

export default SkillManagementPage;