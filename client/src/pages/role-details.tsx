import { useQuery } from "@tanstack/react-query";
import { Loader2, ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Progress } from "@/components/ui/progress";

interface Employee {
  id: number;
  name: string;
  email: string;
}

interface SkillMatch {
  employeeId: number;
  name: string;
  email: string;
  matchPercentage: number;
  analysis: string;
  matchingSkills?: string[];
  skillGaps?: string[];
  developmentAreas?: string;
}

interface RoleDetails {
  id: number;
  name: string;
  description: string;
  department: {
    id: number;
    name: string;
  };
  skills: {
    id: number;
    name: string;
    definition: string;
    category: string;
  }[];
  employees: Employee[];
}

export default function RoleDetailsPage({ params }: { params: { id: string } }) {
  const [, navigate] = useLocation();
  const roleId = parseInt(params.id);

  const { data: roleDetails, isLoading: loadingRole, error: roleError } = useQuery<RoleDetails>({
    queryKey: [`/api/skill-framework/roles/${roleId}`],
    enabled: !isNaN(roleId),
  });

  const { data: skillMatches, isLoading: loadingMatches } = useQuery<SkillMatch[]>({
    queryKey: [`/api/skill-framework/roles/${roleId}/skill-matches`],
    enabled: !isNaN(roleId),
  });

  if (isNaN(roleId)) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="text-center text-red-500">
            <h2 className="text-2xl font-bold">Invalid Role ID</h2>
            <p>Please provide a valid role ID</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (loadingRole || loadingMatches) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (roleError || !roleDetails) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="text-center text-red-500">
            <h2 className="text-2xl font-bold">Error Loading Role Details</h2>
            <p>{roleError instanceof Error ? roleError.message : "Role not found"}</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-8">
        <Button
          variant="ghost"
          className="flex items-center gap-2"
          onClick={() => navigate("/admin/roles")}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Roles
        </Button>

        <div className="grid gap-6">
          <div>
            <div className="flex items-center gap-4">
              <h1 className="text-3xl font-bold">{roleDetails.name}</h1>
              <Badge>{roleDetails.department.name}</Badge>
            </div>
            <p className="text-muted-foreground mt-2">{roleDetails.description}</p>
          </div>

          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Required Skills</h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {roleDetails.skills.map((skill) => (
                <Card key={skill.id} className="p-4">
                  <h3 className="font-semibold">{skill.name}</h3>
                  <Badge variant="secondary" className="mt-2">
                    {skill.category}
                  </Badge>
                  <p className="text-sm text-muted-foreground mt-2">
                    {skill.definition}
                  </p>
                </Card>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">
              Current Employees in Role ({roleDetails.employees.length})
            </h2>
            {roleDetails.employees.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {roleDetails.employees.map((employee) => (
                  <Card key={employee.id} className="p-4">
                    <div className="flex items-center gap-4">
                      <Avatar>
                        <AvatarFallback>
                          {employee.name.split(" ").map((n) => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-semibold">{employee.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {employee.email}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">
                No employees currently assigned to this role
              </p>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">
              Skill Match Analysis
            </h2>
            <div className="space-y-6">
              {skillMatches?.map((match) => (
                <div key={match.employeeId} className="space-y-4 p-4 border rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">{match.name}</h3>
                      <p className="text-sm text-muted-foreground">{match.email}</p>
                    </div>
                    <Badge variant={match.matchPercentage > 70 ? "default" : "secondary"}>
                      {match.matchPercentage}% Match
                    </Badge>
                  </div>

                  <Progress value={match.matchPercentage} className="h-2" />

                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">{match.analysis}</p>

                    {match.matchingSkills && match.matchingSkills.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2">Matching Skills:</h4>
                        <div className="flex flex-wrap gap-2">
                          {match.matchingSkills.map((skill, idx) => (
                            <Badge key={idx} variant="outline" className="bg-green-50">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {match.skillGaps && match.skillGaps.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2">Skill Gaps:</h4>
                        <div className="flex flex-wrap gap-2">
                          {match.skillGaps.map((skill, idx) => (
                            <Badge key={idx} variant="outline" className="bg-red-50">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {match.developmentAreas && (
                      <div>
                        <h4 className="text-sm font-medium mb-2">Development Areas:</h4>
                        <p className="text-sm text-muted-foreground">{match.developmentAreas}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {!skillMatches?.length && (
                <p className="text-muted-foreground text-center py-4">
                  No skill match analysis available
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}