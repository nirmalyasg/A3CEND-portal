import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { EmployeeCohort, HrmsProfile } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Edit, Users } from "lucide-react";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Loader2 } from "lucide-react";

type CohortWithEmployees = EmployeeCohort & {
  employees: HrmsProfile[];
};

export default function EmployeeCohortDetailsPage({ params }: { params: { id: string } }) {
  const [, setLocation] = useLocation();
  const cohortId = parseInt(params.id);

  const { data: cohortData, isLoading: cohortLoading } = useQuery<CohortWithEmployees>({
    queryKey: [`/api/employee-cohorts/${cohortId}`],
    enabled: !!cohortId,
  });

  const { data: allEmployees, isLoading: employeesLoading } = useQuery<HrmsProfile[]>({
    queryKey: ['/api/employees'],
  });

  if (cohortLoading || employeesLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!cohortData) {
    return (
      <ModernDashboardLayout>
        <div className="text-center py-8">
          Cohort not found
        </div>
      </ModernDashboardLayout>
    );
  }

  // Filter employees based on cohort's employeeIds
  const cohortEmployees = allEmployees?.filter(
    employee => cohortData.employeeIds?.includes(employee.id)
  ) || [];

  return (
    <ModernDashboardLayout>
      <div className="flex flex-col gap-6 p-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/employee-cohorts">Employee Cohorts</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{cohortData.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>{cohortData.name}</CardTitle>
                <CardDescription>{cohortData.description}</CardDescription>
              </div>
              <Button variant="outline" onClick={() => setLocation(`/employee-cohorts/${cohortId}/edit`)}>
                <Edit className="w-4 h-4 mr-2" /> Edit Cohort
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <div>
                <h3 className="font-semibold mb-2">Location Preference</h3>
                <Badge variant="secondary" className="capitalize">{cohortData.locationPreference}</Badge>
              </div>

              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-semibold">Assigned Employees ({cohortEmployees.length})</h3>
                  <Button variant="outline" onClick={() => setLocation(`/employee-cohorts/${cohortId}/assign`)}>
                    <Users className="w-4 h-4 mr-2" /> Assign Employees
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {cohortEmployees.map((employee) => (
                    <Card key={employee.id} className="cursor-pointer hover:bg-accent">
                      <CardHeader>
                        <CardTitle className="text-lg">{employee.firstName} {employee.lastName}</CardTitle>
                        <CardDescription>{employee.jobTitle || 'No title'}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">{employee.department || 'No department'}</p>
                        {employee.email && (
                          <p className="text-sm text-muted-foreground mt-1">{employee.email}</p>
                        )}
                      </CardContent>
                      <CardFooter>
                        <Button variant="ghost" size="sm" onClick={(e) => {
                          e.stopPropagation();
                          setLocation(`/admin/employees/${employee.id}`);
                        }}>
                          <Edit className="w-4 h-4 mr-2" /> View Profile
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                  {cohortEmployees.length === 0 && (
                    <div className="col-span-full text-center py-8 text-muted-foreground">
                      <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No employees assigned to this cohort yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </ModernDashboardLayout>
  );
}