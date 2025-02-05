import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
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
import { Loader2, Plus, Filter } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCoachCohortSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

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

const PERFORMANCE_RANGES = [
  { label: "All Ratings", value: "all" },
  { label: "4.5 and above", value: "4.5" },
  { label: "4.0 and above", value: "4.0" },
  { label: "3.5 and above", value: "3.5" },
  { label: "3.0 and above", value: "3.0" },
];

export default function EmployeeManagementPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [performanceFilter, setPerformanceFilter] = useState<string>("all");
  const [skillFilter, setSkillFilter] = useState<string>("");
  const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);
  const [createCohortOpen, setCreateCohortOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: employees, isLoading } = useQuery<EmployeeProfile[]>({
    queryKey: ["/api/employees"],
  });

  const form = useForm({
    resolver: zodResolver(insertCoachCohortSchema),
    defaultValues: {
      name: "",
      description: "",
      locationPreference: "remote",
      competencyAreas: [],
      costRange: {
        min: 0,
        max: 0,
        currency: "USD"
      },
      isActive: true
    },
  });

  const createCohortMutation = useMutation({
    mutationFn: async (data: any) => {
      const cohortData = {
        ...data,
        employeeIds: selectedEmployees,
      };

      const response = await apiRequest("POST", "/api/coach-cohorts", cohortData);
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to create cohort");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coach-cohorts"] });
      setCreateCohortOpen(false);
      form.reset();
      setSelectedEmployees([]);
      toast({ title: "Learning cohort created successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create cohort",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredEmployees = employees?.filter((employee) => {
    const matchesSearch =
      searchTerm === "" ||
      employee.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      employee.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      employee.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      employee.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDepartment =
      departmentFilter === "all" || employee.department === departmentFilter;

    const matchesPerformance =
      performanceFilter === "all" ||
      employee.performanceRating >= Number(performanceFilter);

    const matchesSkill =
      skillFilter === "" ||
      employee.skills?.some((skill) =>
        skill.name.toLowerCase().includes(skillFilter.toLowerCase())
      );

    return matchesSearch && matchesDepartment && matchesPerformance && matchesSkill;
  });

  const departments = Array.from(
    new Set(employees?.map((emp) => emp.department).filter((dept): dept is string => !!dept) || [])
  ).sort();

  const allSkills = Array.from(
    new Set(
      employees
        ?.flatMap((emp) => emp.skills?.map((skill) => skill.name) || [])
        .filter(Boolean) || []
    )
  ).sort();

  const columns = [
    {
      id: "select",
      header: ({ table }: any) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }: any) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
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
  ];

  const handleRowClick = (row: any) => {
    setLocation(`/employee/${row.original.id}`);
  };

  const onSubmitCohort = async (data: any) => {
    try {
      await createCohortMutation.mutateAsync(data);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Employee Management</CardTitle>
                <CardDescription>
                  View, filter, and manage employee profiles, skills, and performance
                </CardDescription>
              </div>
              {selectedEmployees.length > 0 && (
                <Dialog open={createCohortOpen} onOpenChange={setCreateCohortOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Learning Cohort
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create Learning Cohort</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmitCohort)} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Cohort Name</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="Enter cohort name" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Description</FormLabel>
                              <FormControl>
                                <Textarea {...field} placeholder="Describe the cohort's focus and objectives..." />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button
                          type="submit"
                          disabled={createCohortMutation.isPending}
                        >
                          {createCohortMutation.isPending && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          )}
                          Create Cohort with {selectedEmployees.length} Employee
                          {selectedEmployees.length !== 1 ? "s" : ""}
                        </Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-6 space-y-4">
              <div className="flex gap-4">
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
              <div className="flex gap-4">
                <div className="w-[250px]">
                  <Select
                    value={performanceFilter}
                    onValueChange={setPerformanceFilter}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Filter by performance" />
                    </SelectTrigger>
                    <SelectContent>
                      {PERFORMANCE_RANGES.map((range) => (
                        <SelectItem key={range.value} value={range.value}>
                          {range.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-[250px]">
                  <Select
                    value={skillFilter}
                    onValueChange={setSkillFilter}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Filter by skill" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Skills</SelectItem>
                      {allSkills.map((skill) => (
                        <SelectItem key={skill} value={skill}>
                          {skill}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DataTable
              columns={columns}
              data={filteredEmployees || []}
              pagination
              onRowClick={handleRowClick}
              onRowSelectionChange={setSelectedEmployees}
            />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}