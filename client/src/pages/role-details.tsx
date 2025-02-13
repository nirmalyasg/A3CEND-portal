import { useQuery } from "@tanstack/react-query";
import { Loader2, ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";

interface Employee {
  id: number;
  name: string;
  email: string;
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

  // Updated query key to match the server route structure
  const { data: roleDetails, isLoading, error } = useQuery<RoleDetails>({
    queryKey: ['/api/skill-framework/role', roleId],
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

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !roleDetails) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="text-center text-red-500">
            <h2 className="text-2xl font-bold">Error Loading Role Details</h2>
            <p>{error instanceof Error ? error.message : "Role not found"}</p>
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
          onClick={() => navigate("/skill-framework")}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Skill Framework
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
              Employees in this Role ({roleDetails.employees.length})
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
        </div>
      </div>
    </DashboardLayout>
  );
}