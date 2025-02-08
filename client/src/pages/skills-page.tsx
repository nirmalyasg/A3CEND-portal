import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Target } from "lucide-react";

export default function SkillsPage() {
  const { user } = useAuth();

  // First fetch the user's profile to get department and role
  const { data: profile, isLoading: loadingProfile } = useQuery({
    queryKey: [`/api/users/${user?.id}/profile`],
    enabled: !!user?.id,
  });

  // Then fetch skills based on department and role
  const { data: skills, isLoading: loadingSkills } = useQuery<Skill[]>({
    queryKey: [`/api/skill-framework/users/${user?.id}/relevant-skills`],
    enabled: !!user?.id,
  });

  if (loadingProfile || loadingSkills) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  const jobTitle = profile?.hrms?.jobTitle || 'Unknown Role';
  const department = profile?.hrms?.department || 'Unknown Department';

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">My Skills Framework</h1>
          <p className="text-muted-foreground">
            Skills relevant to your role: {jobTitle} in {department}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {skills?.map((skill) => (
            <Card key={skill.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {skill.name}
                  <Badge variant="outline">Level {skill.level}</Badge>
                </CardTitle>
                <CardDescription className="flex items-center">
                  <Target className="h-4 w-4 mr-2" />
                  {skill.category}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{skill.description}</p>
              </CardContent>
            </Card>
          ))}

          {(!skills || skills.length === 0) && (
            <div className="col-span-full text-center py-8 text-muted-foreground">
              No skills have been mapped to your current role.
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}