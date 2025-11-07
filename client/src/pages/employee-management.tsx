import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import {
  Coach,
  CoachCohort,
  Skill,
  employeeCohorts,
  insertEmployeeCohortSchema,
} from "@shared/schema";

interface EmployeeCohort {
  id: number;
  name: string;
  description: string;
  locationPreference: string;
  employeeIds: number[];
}
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Trash, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DataTable } from "@/components/ui/data-table";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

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
  performanceRating: number | null;
}

const LOCATION_PREFERENCES = ["remote", "in-person", "hybrid"] as const;
const PERFORMANCE_RANGES = [
  { label: "All Ratings", value: "all" },
  { label: "4.5 and above", value: "4.5" },
  { label: "4.0 and above", value: "4.0" },
  { label: "3.5 and above", value: "3.5" },
  { label: "3.0 and above", value: "3.0" },
];

type UpdateCohortInput = z.infer<typeof insertEmployeeCohortSchema>;

export default function EmployeeManagementPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [performanceFilter, setPerformanceFilter] = useState<string>("all");
  const [skillFilter, setSkillFilter] = useState<string>("all");
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([]);
  const [createCohortOpen, setCreateCohortOpen] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const { data: employees, isLoading: employeesLoading } = useQuery<
    EmployeeProfile[]
  >({
    queryKey: ["/api/employees"],
  });
  const { data: features, isLoading: featureLoading } = useQuery<
    EmployeeProfile[]
  >({ queryKey: ["/api/feature-flag"] });

  const updateFeatureFlagMutation = useMutation({
    mutationFn: async ({ featureFlagId, userId, isEnabled }: any) => {
      return await apiRequest(`/api/feature-flag/${featureFlagId}/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, isEnabled }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({ title: "User updated successfully" });
    },
    onError: (error: Error) => {
      console.error("Update user error:", error);
      toast({
        title: "Failed to update user",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  const deleteUserMutation = useMutation({
    mutationFn: async (email: string) => {
      return await apiRequest(`/api/users/email/${email}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({ title: "User deleted successfully" });
    },
    onError: (error: Error) => {
      console.error("Delete user error:", error);
      toast({
        title: "Failed to delete user",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  const updateUserMutation = useMutation({
    mutationFn: async ({
      id,
      body,
    }: {
      id: string;
      body: Record<string, any>;
    }) => {
      console.log(`updating `, { id, body });
      return await apiRequest(`/api/users/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({ title: "User deleted successfully" });
    },
    onError: (error: Error) => {
      console.error("Update user error:", error);
      toast({
        title: "Failed to update user",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const { data: skills, isLoading: skillsLoading } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
  });

  const { data: cohorts, isLoading: cohortsLoading } = useQuery<
    EmployeeCohort[]
  >({
    queryKey: ["/api/employee-cohorts"],
  });

  const form = useForm<UpdateCohortInput>({
    resolver: zodResolver(insertEmployeeCohortSchema),
    defaultValues: {
      name: "",
      description: "",
      locationPreference: "remote",
      employeeIds: [],
    },
  });

  const createCohortMutation = useMutation({
    mutationFn: async (data: UpdateCohortInput) => {
      const cohortData = {
        ...data,
        employeeIds: selectedEmployeeIds,
      };

      return await apiRequest("/api/employee-cohorts", {
        method: "POST",
        body: JSON.stringify(cohortData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employee-cohorts"] });
      setCreateCohortOpen(false);
      form.reset();
      setSelectedEmployeeIds([]);
      toast({ title: "Learning cohort created successfully" });
    },
    onError: (error: Error) => {
      console.error("Create cohort error:", error);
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
      (employee.performanceRating !== null &&
        employee.performanceRating >= Number(performanceFilter));

    const matchesSkill =
      skillFilter === "all" ||
      employee.skills?.some(
        (skill) => skill.name.toLowerCase() === skillFilter.toLowerCase(),
      );

    return (
      matchesSearch && matchesDepartment && matchesPerformance && matchesSkill
    );
  });

  const departments = Array.from(
    new Set(
      employees
        ?.map((emp) => emp.department)
        .filter((dept): dept is string => !!dept) || [],
    ),
  ).sort();

  const handleRowClick = (row: any) => {
    // navigate(`/admin/employees/${row.original.id}`);
  };

  const onSubmit = async (data: UpdateCohortInput) => {
    try {
      await createCohortMutation.mutateAsync(data);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  if (employeesLoading || skillsLoading || cohortsLoading || featureLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </ModernDashboardLayout>
    );
  }

  // helper to format names like "AI_PRACTICE" -> "AI Practice"
  function formatFeatureName(name: string) {
    if (!name) return "";

    const ACRONYMS = ["AI", "API", "DB", "ID", "UI", "UX"];

    return name
      .split("_")
      .map((part) => {
        const upper = part.toUpperCase();
        if (ACRONYMS.includes(upper)) return upper;
        const lower = part.toLowerCase();
        return lower.charAt(0).toUpperCase() + lower.slice(1);
      })
      .join(" ");
  }

  const featureColumns = features?.data?.map((feature) => ({
    accessorKey: `feature.${feature.name}`,
    header: <span>{formatFeatureName(feature.name)}</span>,
    cell: ({ row }: { row: any }) => {
      const userId = row.original?.userId;
      const isEnabled = row.original?.features?.[feature?.name]??true;
      return (
        <Button
          variant={isEnabled ? "default" : "outline"}
          size="sm"
          className="capitalize"
          onClick={() => {
            updateFeatureFlagMutation.mutate({
              featureFlagId: feature.id,
              userId,
              isEnabled: !isEnabled,
            });
          }}
          disabled={updateUserMutation.isPending}
        >
          {isEnabled ? "Disable" : "Enable"}
        </Button>
      );
    },
  }));

  const columns = [
    {
      id: "select",
      header: ({ table }: any) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => {
            table.toggleAllPageRowsSelected(!!value);
            const ids = value
              ? table.getFilteredRowModel().rows.map((row) => row.original.id)
              : [];
            setSelectedEmployeeIds(ids);
          }}
          aria-label="Select all"
        />
      ),
      cell: ({ row }: any) => (
        <div className="px-1" onClick={(e) => e.stopPropagation()}>
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => {
              row.toggleSelected(!!value);
              setSelectedEmployeeIds((prev) => {
                if (value) {
                  return [...prev, row.original.id];
                }
                return prev.filter((id) => id !== row.original.id);
              });
            }}
            aria-label="Select row"
          />
        </div>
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
        if (rating === undefined || rating === null) {
          return <Badge variant="secondary">N/A</Badge>;
        }
        return (
          <Badge variant={rating >= 4 ? "default" : "secondary"}>
            {rating.toFixed(1)}
          </Badge>
        );
      },
    },
    ...(featureColumns || []),

    // {
    //   accessorKey: "user.isAIAvatarEnabled",
    //   header: "AI Avatar",
    //   cell: ({ row }: { row: any }) => {
    //     const isAIAvatarEnabled = row.original?.user?.isAIAvatarEnabled;

    //     return (
    //       <Button
    //         variant="outline"
    //         size="sm"
    //         onClick={() => {
    //           console.log({
    //             isAIAvatarEnabled,
    //           });
    //           updateUserMutation.mutate({
    //             id: row.original.userId,
    //             body: {
    //               isAIAvatarEnabled: !isAIAvatarEnabled,
    //             },
    //           });
    //         }}
    //         disabled={updateUserMutation.isPending}
    //         title="Update avatar status"

    //       >
    //         {isAIAvatarEnabled ? "Disable" : "Enable"}
    //         {/* {updateUserMutation.isPending && (
    //           <LoadingSpinner className="ml-2" />
    //         )} */}
    //       </Button>
    //     );
    //   },
    // },
    {
      id: "actions",
      cell: ({ row }: { row: any }) => {
        const employee = row.original;
        const [isAlertOpen, setIsAlertOpen] = useState(false);

        return (
          <div
            className="flex items-center justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsAlertOpen(true)}
                title="Delete User"
              >
                <Trash className="h-4 w-4 text-red-500" />
              </Button>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete the user{" "}
                    <strong>
                      {employee.firstName} {employee.lastName}
                    </strong>{" "}
                    ({employee.email}) and all associated data. This action
                    cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      deleteUserMutation.mutate(employee.email);
                    }}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Delete User
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        );
      },
    },
  ];

  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div className="space-y-2">
                <CardTitle>Employee Management</CardTitle>
                <CardDescription>
                  View, filter, and manage employee profiles, skills, and
                  performance
                </CardDescription>
              </div>
              <div className="flex gap-4">
                {selectedEmployeeIds.length > 0 && (
                  <Dialog
                    open={createCohortOpen}
                    onOpenChange={setCreateCohortOpen}
                  >
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        Create Learning Cohort ({selectedEmployeeIds.length})
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create Learning Cohort</DialogTitle>
                      </DialogHeader>
                      <Form {...form}>
                        <form
                          onSubmit={form.handleSubmit(onSubmit)}
                          className="space-y-4"
                        >
                          <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Cohort Name</FormLabel>
                                <FormControl>
                                  <Input {...field} />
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
                                  <Textarea {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="locationPreference"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Location Preference</FormLabel>
                                <Select
                                  onValueChange={field.onChange}
                                  value={field.value}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select location preference" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {LOCATION_PREFERENCES.map((pref) => (
                                      <SelectItem key={pref} value={pref}>
                                        {pref.charAt(0).toUpperCase() +
                                          pref.slice(1)}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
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
                            Create Cohort with {selectedEmployeeIds.length}{" "}
                            Employee
                            {selectedEmployeeIds.length !== 1 ? "s" : ""}
                          </Button>
                        </form>
                      </Form>
                    </DialogContent>
                  </Dialog>
                )}
                <Button
                  variant="outline"
                  onClick={() => navigate("/employee-cohorts")}
                >
                  <Users className="mr-2 h-4 w-4" />
                  View Cohorts
                </Button>
              </div>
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
                  <Select value={skillFilter} onValueChange={setSkillFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Filter by skill" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Skills</SelectItem>
                      {skills?.map((skill) => (
                        <SelectItem key={skill.id} value={skill.name}>
                          {skill.name}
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
              state={{
                rowSelection: selectedEmployeeIds.reduce(
                  (acc, id) => {
                    acc[id] = true;
                    return acc;
                  },
                  {} as Record<number, boolean>,
                ),
              }}
            />
          </CardContent>
        </Card>
      </div>
    </ModernDashboardLayout>
  );
}
