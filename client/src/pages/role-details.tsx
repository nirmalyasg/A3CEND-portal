import { useQuery, useMutation } from "@tanstack/react-query";
import { Loader2, ArrowLeft, Star, BrainCircuit, Target, BookOpen, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useCallback, useState } from "react";

interface Employee {
  id: number;
  name: string;
  email: string;
}

interface Skill {
  id: number;
  name: string;
  definition: string;
  category: string;
}

interface SkillWithProficiency {
  skill: Skill;
  proficiencyLevel: string;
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
  skillsByCompetencyArea: Record<string, SkillWithProficiency[]>;
  employees: Employee[];
}

interface AvailableSkills {
  [competencyArea: string]: Array<{
    id: number;
    name: string;
    definition: string;
    category: string;
  }>;
}

export default function RoleDetailsPage({ params }: { params: { id: string } }) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const roleId = parseInt(params.id);
  const [selectedCompetencyArea, setSelectedCompetencyArea] = useState<string>("");
  const [selectedSkills, setSelectedSkills] = useState<Record<number, string>>({});

  const { data: roleDetails, isLoading: loadingRole, error: roleError } = useQuery<RoleDetails>({
    queryKey: [`/api/roles/${roleId}`],
    enabled: !isNaN(roleId),
  });

  const { data: availableSkills, isLoading: loadingSkills } = useQuery<AvailableSkills>({
    queryKey: ['/api/roles/available-skills'],
    enabled: !isNaN(roleId),
  });

  const { data: skillMatches, isLoading: loadingMatches } = useQuery<SkillMatch[]>({
    queryKey: [`/api/skill-framework/roles/${roleId}/skill-matches`],
    enabled: !isNaN(roleId),
  });

  const assignSkillsMutation = useMutation({
    mutationFn: async (skills: Array<{ skillId: number; competencyAreaId: number; proficiencyLevel: string }>) => {
      const res = await apiRequest('POST', `/api/roles/${roleId}/skills`, { skills });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to assign skills');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/roles/${roleId}`] });
      toast({
        title: "Skills Updated",
        description: "Role skills have been successfully updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSkillAssignment = useCallback(async () => {
    const skillAssignments = Object.entries(selectedSkills).map(([skillId, proficiencyLevel]) => ({
      skillId: parseInt(skillId),
      competencyAreaId: 1, // This should be dynamically fetched based on the skill
      proficiencyLevel,
    }));

    await assignSkillsMutation.mutateAsync(skillAssignments);
  }, [selectedSkills, assignSkillsMutation]);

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

  if (loadingRole || loadingMatches || loadingSkills) {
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

  const getProficiencyColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'beginner':
      case 'foundational':
        return 'bg-blue-100 text-blue-800';
      case 'intermediate':
        return 'bg-green-100 text-green-800';
      case 'advanced':
        return 'bg-purple-100 text-purple-800';
      case 'expert':
      case 'transformative':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getCompetencyIcon = (area: string) => {
    switch (area.toLowerCase()) {
      case 'technical':
        return <BrainCircuit className="h-5 w-5 text-primary" />;
      case 'professional':
        return <Star className="h-5 w-5 text-primary" />;
      case 'domain':
        return <Target className="h-5 w-5 text-primary" />;
      default:
        return <BookOpen className="h-5 w-5 text-primary" />;
    }
  };

  const hasSkills = roleDetails.skillsByCompetencyArea &&
    Object.keys(roleDetails.skillsByCompetencyArea).length > 0;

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
              <h1 className="text-3xl font-bold">{roleDetails?.name}</h1>
              <Badge>{roleDetails?.department.name}</Badge>
            </div>
            <p className="text-muted-foreground mt-2">{roleDetails?.description}</p>
          </div>

          {/* Skill Management Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Manage Skills</span>
                <Button 
                  onClick={handleSkillAssignment}
                  disabled={assignSkillsMutation.isPending || Object.keys(selectedSkills).length === 0}
                >
                  {assignSkillsMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Plus className="h-4 w-4 mr-2" />
                  )}
                  Save Skills
                </Button>
              </CardTitle>
              <CardDescription>
                Select skills and proficiency levels required for this role
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Select
                  value={selectedCompetencyArea}
                  onValueChange={setSelectedCompetencyArea}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Competency Area" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableSkills && Object.keys(availableSkills).map((area) => (
                      <SelectItem key={area} value={area}>
                        {area}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {selectedCompetencyArea && availableSkills && (
                  <div className="grid gap-4">
                    {availableSkills[selectedCompetencyArea].map((skill) => (
                      <div key={skill.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <h3 className="font-medium">{skill.name}</h3>
                          <p className="text-sm text-muted-foreground">{skill.definition}</p>
                        </div>
                        <Select
                          value={selectedSkills[skill.id] || ""}
                          onValueChange={(value) => setSelectedSkills(prev => ({
                            ...prev,
                            [skill.id]: value
                          }))}
                        >
                          <SelectTrigger className="w-[200px]">
                            <SelectValue placeholder="Select Proficiency" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Foundational">Foundational</SelectItem>
                            <SelectItem value="Intermediate">Intermediate</SelectItem>
                            <SelectItem value="Advanced">Advanced</SelectItem>
                            <SelectItem value="Expert">Expert</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {hasSkills ? (
            <div className="grid gap-6">
              {Object.entries(roleDetails.skillsByCompetencyArea).map(([area, skills]) => (
                <Card key={area}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      {getCompetencyIcon(area)}
                      {area}
                    </CardTitle>
                    <CardDescription>
                      Required skills and proficiency levels for {area.toLowerCase()} competencies
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {skills.map(({ skill, proficiencyLevel }) => (
                        <div key={skill.id} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-medium">{skill.name}</h3>
                              <p className="text-sm text-muted-foreground">{skill.definition}</p>
                            </div>
                            <Badge className={getProficiencyColor(proficiencyLevel)}>
                              {proficiencyLevel}
                            </Badge>
                          </div>
                          <Progress 
                            value={
                              proficiencyLevel.toLowerCase() === 'foundational' ? 25 :
                              proficiencyLevel.toLowerCase() === 'intermediate' ? 50 :
                              proficiencyLevel.toLowerCase() === 'advanced' ? 75 :
                              proficiencyLevel.toLowerCase() === 'expert' ? 100 : 0
                            } 
                            className="h-2" 
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-6">
                <p className="text-center text-muted-foreground">
                  No skills defined for this role yet
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Current Employees ({roleDetails.employees?.length || 0})</CardTitle>
            </CardHeader>
            <CardContent>
              {roleDetails.employees && roleDetails.employees.length > 0 ? (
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Skill Match Analysis</CardTitle>
            </CardHeader>
            <CardContent>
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
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}