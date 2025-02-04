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
import { Loader2 } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";

interface HrmsProfile {
  id: number;
  firstName: string;
  lastName: string;
  employeeId: string;
  jobTitle: string;
  department: string;
  employmentStatus: string;
}

interface TmsProfile {
  id: number;
  userId: number;
  careerAspirations: string;
  skills: {
    name: string;
    level: string;
    yearsOfExperience: number;
  }[];
}

export default function EmployeeManagementPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("");

  const { data: employees, isLoading } = useQuery<HrmsProfile[]>({
    queryKey: ["/api/employees"],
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
      employee.employeeId.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDepartment =
      departmentFilter === "" || employee.department === departmentFilter;

    return matchesSearch && matchesDepartment;
  });

  const departments = Array.from(
    new Set(employees?.map((emp) => emp.department) || [])
  );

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
      accessorKey: "jobTitle",
      header: "Job Title",
    },
    {
      accessorKey: "department",
      header: "Department",
    },
    {
      accessorKey: "employmentStatus",
      header: "Status",
    },
  ];

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <Card>
          <CardHeader>
            <CardTitle>Employee Management</CardTitle>
            <CardDescription>
              View and manage employee profiles across the organization
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6 flex gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search by name or employee ID..."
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
                    <SelectItem value="">All Departments</SelectItem>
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
            />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}