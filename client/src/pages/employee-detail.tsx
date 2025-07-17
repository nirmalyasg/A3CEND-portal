import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

interface EmployeeProfile {
  id: number;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
  department: string;
  employmentStatus: string;
  skills: {
    name: string;
    level: string;
    yearsOfExperience: number;
  }[];
  careerAspirations: string;
  performanceRating: number;
}

export default function EmployeeDetail({ params }: { params: { id: string } }) {
  console.log("Employee Detail Page - ID:", params.id);

  const { data: employee, isLoading, error } = useQuery<EmployeeProfile>({
    queryKey: ["/api/employees", params.id],
    enabled: !!params.id,
  });

  console.log("Employee data:", employee);
  console.log("Loading:", isLoading);
  console.log("Error:", error);

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (error || !employee) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-6">
          <Card>
            <CardHeader>
              <CardTitle>Error</CardTitle>
              <CardDescription>
                Failed to load employee profile. Please try again later.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-6">
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/admin/employees">Employees</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{`${employee.firstName} ${employee.lastName}`}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="grid gap-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Employee Information</CardTitle>
              <CardDescription>Basic employee details and current status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Employee ID</h3>
                    <p className="text-lg">{employee.employeeId}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Full Name</h3>
                    <p className="text-lg">{employee.firstName} {employee.lastName}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Email</h3>
                    <p className="text-lg">{employee.email}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Department</h3>
                    <p className="text-lg">{employee.department}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Job Title</h3>
                    <p className="text-lg">{employee.jobTitle}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Status</h3>
                    <Badge variant="outline">{employee.employmentStatus}</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Skills and Career */}
          <Card>
            <CardHeader>
              <CardTitle>Skills & Career Development</CardTitle>
              <CardDescription>Professional skills and career trajectory</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {employee.skills?.map((skill) => (
                      <Badge key={skill.name} variant="secondary">
                        {skill.name} ({skill.level}) - {skill.yearsOfExperience}y
                      </Badge>
                    )) ?? <p className="text-muted-foreground">No skills listed</p>}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Career Aspirations</h3>
                  <p className="text-muted-foreground">{employee.careerAspirations || 'No career aspirations listed'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Performance Overview</CardTitle>
              <CardDescription>Current performance metrics and ratings</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Performance Rating</h3>
                  <div className="flex items-center gap-2">
                    <Badge variant={employee.performanceRating >= 4 ? "default" : "secondary"}>
                      {employee.performanceRating?.toFixed(1) ?? 'N/A'}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {employee.performanceRating >= 4 ? "Exceeding Expectations" :
                        employee.performanceRating >= 3 ? "Meeting Expectations" : "Needs Improvement"}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}