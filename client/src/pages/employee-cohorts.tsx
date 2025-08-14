import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { EmployeeCohort } from "@shared/schema";
import { Loader2, Plus } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { useLocation } from "wouter";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const LOCATION_PREFERENCES = ["remote", "in-person", "hybrid"] as const;

export default function EmployeeCohortsPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [addCohortOpen, setAddCohortOpen] = useState(false);

  const { data: cohorts, isLoading: cohortsLoading } = useQuery<
    EmployeeCohort[]
  >({
    queryKey: ["/api/employee-cohorts"],
  });

  // Cohort Form
  const cohortForm = useForm({
    defaultValues: {
      name: "",
      description: "",
      locationPreference: "remote",
      isActive: true,
    },
  });

  const onSubmitCohort = async (data: any) => {
    try {
      // Add your cohort creation logic here
      // For example:
      // await createCohortMutation.mutateAsync(data);
      toast({ title: "Cohort created successfully" });
      setAddCohortOpen(false);
      cohortForm.reset();
    } catch (error) {
      toast({
        title: "Failed to create cohort",
        variant: "destructive",
      });
    }
  };

  const columns = [
    {
      accessorKey: "name",
      header: "Cohort Name",
    },
    {
      accessorKey: "description",
      header: "Description",
    },
    {
      accessorKey: "locationPreference",
      header: "Location",
      cell: ({ row }: { row: any }) => (
        <Badge variant="secondary" className="capitalize">
          {row.original.locationPreference}
        </Badge>
      ),
    },
    {
      accessorKey: "employeeIds",
      header: "Employees",
      cell: ({ row }: { row: any }) => (
        <Badge variant="outline">
          {Array.isArray(row.original.employeeIds)
            ? row.original.employeeIds.length
            : 0}{" "}
          Members
        </Badge>
      ),
    },
    {
      id: "actions",
      cell: ({ row }: { row: any }) => (
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation(); // Prevent row click when clicking the button
            setLocation(`/employee-cohorts/${row.original.id}`);
          }}
        >
          View Details
        </Button>
      ),
    },
  ];

  const handleRowClick = (row: any) => {
    setLocation(`/employee-cohorts/${row.original.id}`);
  };

  if (cohortsLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Employee Learning Cohorts</CardTitle>
                <CardDescription>
                  View and manage employee learning cohorts
                </CardDescription>
              </div>
              <div className="space-x-2">
                <Dialog open={addCohortOpen} onOpenChange={setAddCohortOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Cohort
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Add New Cohort</DialogTitle>
                    </DialogHeader>
                    <Form {...cohortForm}>
                      <form
                        onSubmit={cohortForm.handleSubmit(onSubmitCohort)}
                        className="space-y-4"
                      >
                        <FormField
                          control={cohortForm.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Cohort Name</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  placeholder="Enter cohort name"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={cohortForm.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Description</FormLabel>
                              <FormControl>
                                <Textarea
                                  {...field}
                                  placeholder="Describe the cohort's focus and objectives..."
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={cohortForm.control}
                          name="locationPreference"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Location Preference</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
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
                        <Button type="submit">Create Cohort</Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={columns}
              data={cohorts || []}
              pagination
              onRowClick={handleRowClick}
            />
          </CardContent>
        </Card>
      </div>
    </ModernDashboardLayout>
  );
}
