import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus, Upload, Briefcase } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

interface Role {
  id: number;
  name: string;
  description: string;
  departmentId: number;
  isProjectRole?: boolean;
}

interface Department {
  id: number;
  name: string;
  description: string;
  roles: Role[];
}

interface RoleSkills {
  skillCount: number;
  skills: {
    id: number;
    name: string;
    definition: string;
  }[];
}

export default function RoleManagementPage() {
  const [, navigate] = useLocation();
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");

  const { data: departments, isLoading: loadingDepartments, error: departmentsError } = useQuery<Department[]>({
    queryKey: ['/api/departments/with-roles'],
  });

  const { data: roleSkills, isLoading: loadingSkills, error: skillsError } = useQuery<Record<number, RoleSkills>>({
    queryKey: ['/api/skill-framework/role-skills'],
  });

  if (loadingDepartments || loadingSkills) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (departmentsError || skillsError) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="text-center text-red-500">
            <h2 className="text-2xl font-bold">Error Loading Data</h2>
            <p>{departmentsError?.message || skillsError?.message}</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const filteredDepartments = selectedDepartment === "all"
    ? departments
    : departments?.filter(dept => dept.id === parseInt(selectedDepartment));

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Role Management</h1>
          <p className="text-muted-foreground mt-2">
            View and manage roles across different departments
          </p>
        </div>

        <div className="flex items-center justify-between">
          <div className="w-[250px]">
            <Select
              value={selectedDepartment}
              onValueChange={setSelectedDepartment}
            >
              <SelectTrigger>
                <SelectValue placeholder="Filter by department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments?.map((department) => (
                  <SelectItem key={department.id} value={department.id.toString()}>
                    {department.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <ScrollArea className="h-[calc(100vh-12rem)]">
          {filteredDepartments?.map((department) => (
            <div key={department.id} className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{department.name}</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {department.roles.map((role) => {
                  const skills = roleSkills?.[role.id];
                  const isProject = role.isProjectRole;

                  return (
                    <Card
                      key={role.id}
                      className="p-6 cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => navigate(`/admin/roles/${role.id}`)}
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-semibold">{role.name}</h3>
                          <div className="flex gap-2">
                            {isProject && (
                              <Badge variant="secondary">
                                <Briefcase className="h-3 w-3 mr-1" />
                                Project
                              </Badge>
                            )}
                            <Badge variant="secondary">
                              {skills?.skillCount || 0} Skills
                            </Badge>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {role.description}
                        </p>
                        {skills && skills.skills.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {skills.skills.slice(0, 3).map((skill) => (
                              <Badge key={skill.id} variant="outline">
                                {skill.name}
                              </Badge>
                            ))}
                            {skills.skills.length > 3 && (
                              <Badge variant="outline">
                                +{skills.skills.length - 3} more
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </ScrollArea>
      </div>
    </DashboardLayout>
  );
}