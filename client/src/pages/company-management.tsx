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

export default function CompanyManagementPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [performanceFilter, setPerformanceFilter] = useState<string>("all");
  const [skillFilter, setSkillFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([]);
  const [selectedCompanyIds, setSelectedCompanyIds] = useState<number[]>([]);
  const [createCohortOpen, setCreateCohortOpen] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const { data: companies, isLoading: companiesLoading } = useQuery<
    EmployeeProfile[]
  >({
    queryKey: ["/api/coaching-companies"],
  });
  const { data: features, isLoading: featureLoading } = useQuery<
    EmployeeProfile[]
  >({ queryKey: ["/api/feature-flag"] });

  const updateFeatureFlagMutation = useMutation({
    mutationFn: async ({ featureFlagId, body }: any) => {
      return await apiRequest(`/api/feature-flag/${featureFlagId}/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-companies"] });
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
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-companies"] });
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
  const filteredCompanies = companies?.data?.filter((company) => {
    const matchesSearch =
      searchTerm === "" ||
      company.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      company.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      company.website?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      company.user?.displayName
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      company.user?.username?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && company.isActive) ||
      (statusFilter === "inactive" && !company.isActive);

    return matchesSearch && matchesStatus;
  });

  // const departments = Array.from(
  //   new Set(
  //     companies
  //       ?.map((emp) => emp.department)
  //       .filter((dept): dept is string => !!dept) || [],
  //   ),
  // ).sort();
  console.log("companies ", companies);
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

  if (companiesLoading || skillsLoading || cohortsLoading || featureLoading) {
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
      const isEnabled = row.original?.features?.[feature.name]??true;
      return (
        <Button
          variant={isEnabled ? "default" : "outline"}
          size="sm"
          className="capitalize"
          onClick={() => {
            updateFeatureFlagMutation.mutate({
              featureFlagId: feature.id,
              body: {
                companyId: row.original?.id,
                userId,
                isEnabled: !isEnabled,
              },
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
            setSelectedCompanyIds(ids);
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
              setSelectedCompanyIds((prev) =>
                value
                  ? [...prev, row.original.id]
                  : prev.filter((id) => id !== row.original.id),
              );
            }}
            aria-label="Select row"
          />
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    },

    {
      accessorKey: "companyName",
      header: "Company Name",
    },

    {
      accessorKey: "email",
      header: "Company Email",
    },

    {
      accessorKey: "website",
      header: "Website",
      cell: ({ row }: any) => {
        const website = row.original.website;
        if (!website) return "-";
        const url = website.startsWith("http") ? website : `https://${website}`;
        return (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            {website.replace(/^https?:\/\//, "")}
          </a>
        );
      },
    },

    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }: any) => (
        <Badge variant={row.original.isActive ? "default" : "secondary"}>
          {row.original.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },

    {
      accessorKey: "user.displayName",
      header: "Owner",
      cell: ({ row }: any) => {
        const user = row.original.user;
        if (!user) return <span className="text-gray-500">No user</span>;
        return (
          <div className="flex items-center gap-2">
            {user.profileImage && (
              <img
                src={user.profileImage}
                alt={user.displayName || user.username}
                className="h-6 w-6 rounded-full"
              />
            )}
            <span>{user.displayName || user.username}</span>
          </div>
        );
      },
    },
    ...(featureColumns || []),
    //  {
    //   id: "aiAvatar",
    //   header: "AI Avatar",
    //   cell: ({ row }: any) => {
    //     const user = row.original.user;
    //     const isAIAvatarEnabled = user?.isAIAvatarEnabled;
    //     const userId = user?.id;

    //     return (
    //       <Button
    //         variant="outline"
    //         size="sm"
    //         onClick={() => {
    //           updateUserMutation.mutate({
    //             id: userId,
    //             body: { isAIAvatarEnabled: !isAIAvatarEnabled },
    //           });
    //         }}
    //         disabled={updateUserMutation.isPending}
    //       >
    //         {isAIAvatarEnabled ? "Disable" : "Enable"}
    //       </Button>
    //     );
    //   },
    // },

    {
      id: "actions",
      cell: ({ row }: any) => {
        const company = row.original;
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
                title="Delete Company"
              >
                <Trash className="h-4 w-4 text-red-500" />
              </Button>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete{" "}
                    <strong>{company.companyName}</strong> ({company.email}).
                    This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      deleteUserMutation.mutate(company.user?.email);
                    }}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Delete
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
                <CardTitle>Company Management</CardTitle>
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
                  {/* <Select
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
                  </Select> */}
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
              data={filteredCompanies || []}
              pagination
              onRowClick={handleRowClick}
              state={{
                rowSelection: selectedCompanyIds.reduce(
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
