import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/ui/data-table";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Eye } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useLocation } from "wouter";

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

const TalentDetailsDialog = ({ employee }: { employee: EmployeeProfile }) => (
  <DialogContent className="max-w-2xl">
    <DialogHeader>
      <DialogTitle>{employee.firstName} {employee.lastName}'s Talent Profile</DialogTitle>
      <DialogDescription>
        Detailed talent and performance information
      </DialogDescription>
    </DialogHeader>
    <div className="grid gap-4">
      <div>
        <h3 className="font-semibold mb-2">Skills</h3>
        <div className="flex flex-wrap gap-2">
          {employee.skills.map((skill) => (
            <Badge key={skill.name} variant="secondary">
              {skill.name} ({skill.level}) - {skill.yearsOfExperience}y
            </Badge>
          ))}
        </div>
      </div>
      <div>
        <h3 className="font-semibold mb-2">Career Aspirations</h3>
        <p className="text-sm text-muted-foreground">{employee.careerAspirations}</p>
      </div>
      <div>
        <h3 className="font-semibold mb-2">Performance Rating</h3>
        <div className="flex items-center gap-2">
          <Badge variant={employee.performanceRating >= 4 ? "default" : "secondary"}>
            {employee.performanceRating.toFixed(1)}
          </Badge>
          <span className="text-sm text-muted-foreground">
            {employee.performanceRating >= 4 ? "Exceeding Expectations" : 
             employee.performanceRating >= 3 ? "Meeting Expectations" : "Needs Improvement"}
          </span>
        </div>
      </div>
    </div>
  </DialogContent>
);

export default function EmployeeManagementPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [, setLocation] = useLocation();

  const { data: employees, isLoading } = useQuery<EmployeeProfile[]>({
    queryKey: ["/api/employees/profiles"],
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  const filteredEmployees = employees?.filter((employee) => {
    const matchesSearch =
      searchTerm === "" ||
      employee.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      employee.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      employee.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      employee.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDepartment =
      departmentFilter === "all" || employee.department === departmentFilter;

    return matchesSearch && matchesDepartment;
  });

  const departments = Array.from(
    new Set(
      employees
        ?.map((emp) => emp.department)
        .filter((dept): dept is string => !!dept) || []
    )
  ).sort();

  const columns = [
    {
      accessorKey: "employeeId",
      header: "Employee ID",
    },
    {
      accessorKey: "firstName",
      header: "First Name",
    },
    {
      accessorKey: "lastName",
      header: "Last Name",
    },
    {
      accessorKey: "email",
      header: "Email",
    },
    {
      accessorKey: "jobTitle",
      header: "Job Title",
    },
    {
      accessorKey: "department",
      header: "Department",
    },
    {
      accessorKey: "skills",
      header: "Skills",
      cell: ({ row }: { row: any }) => {
        const skills = row.original.skills || [];
        return (
          <div className="flex flex-wrap gap-1">
            {skills.slice(0, 2).map((skill: any) => (
              <Badge key={skill.name} variant="secondary" className="text-xs">
                {skill.name} ({skill.level})
              </Badge>
            ))}
            {skills.length > 2 && (
              <Badge variant="outline" className="text-xs">
                +{skills.length - 2} more
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "performanceRating",
      header: "Performance",
      cell: ({ row }: { row: any }) => {
        const rating = row.original.performanceRating;
        return (
          <Badge variant={rating >= 4 ? "default" : "secondary"}>
            {rating.toFixed(1)}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      cell: ({ row }: { row: any }) => {
        return (
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon">
                <Eye className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <TalentDetailsDialog employee={row.original} />
          </Dialog>
        );
      },
    },
  ];

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <Card>
          <CardHeader>
            <CardTitle>Employee Management</CardTitle>
            <CardDescription>
              View and manage employee profiles, skills, and performance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6 flex gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search by name, email, or employee ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="w-[200px]">
                <Select
                  value={departmentFilter}
                  onValueChange={setDepartmentFilter}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DataTable
              columns={columns}
              data={filteredEmployees || []}
              pagination
              onRowClick={(row) => setLocation(`/employee/${row.id}`)}
            />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}