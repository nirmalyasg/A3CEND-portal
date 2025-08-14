import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, UserPlus, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

// Define the schema for individual course enrollment
const singleAssignCourseSchema = z.object({
  courseId: z.number(),
  employeeId: z.string(),
});

// Define the schema for multiple employee assignment
const multipleAssignCourseSchema = z.object({
  courseId: z.number(),
  employeeIds: z.array(z.string()).min(1, "Select at least one employee"),
});

// Define the schema for cohort assignment
const cohortAssignCourseSchema = z.object({
  courseId: z.number(),
  cohortId: z.number(),
});

type AssignCourseFormProps = {
  courseId: number;
  onAssignmentSuccess?: () => void;
};

const AssignCourseForm = ({
  courseId,
  onAssignmentSuccess,
}: AssignCourseFormProps) => {
  const [open, setOpen] = useState(false);
  const [assignmentType, setAssignmentType] = useState<
    "individual" | "multiple" | "cohort"
  >("individual");
  const { user } = useAuth();
  const isCoach = user?.userType === "coach";

  const { toast } = useToast();
  const navigate = useNavigate();
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);

  // Fetch all employees to select from
  const { data: employees = [], isLoading: loadingEmployees } = useQuery<any[]>(
    {
      queryKey: ["/api/employees"],
      enabled: !!user?.isAdmin ||isCoach,
    },
  );

  // Fetch employee cohorts
  const { data: cohorts = [], isLoading: loadingCohorts } = useQuery<any[]>({
    queryKey: ["/api/employee-cohorts"],
    enabled: !!user?.isAdmin,
  });

  // Individual employee assignment form
  const individualForm = useForm({
    resolver: zodResolver(singleAssignCourseSchema),
    defaultValues: {
      courseId: courseId,
      employeeId: "",
    },
  });

  // Multiple employees assignment form
  const multipleForm = useForm<z.infer<typeof multipleAssignCourseSchema>>({
    resolver: zodResolver(multipleAssignCourseSchema),
    defaultValues: {
      courseId: courseId,
      employeeIds: [],
    },
  });

  // Cohort assignment form
  const cohortForm = useForm({
    resolver: zodResolver(cohortAssignCourseSchema),
    defaultValues: {
      courseId: courseId,
      cohortId: undefined as unknown as number,
    },
  });

  // Mutation to assign a course to an individual employee
  const assignIndividualMutation = useMutation({
    mutationFn: async (values: z.infer<typeof singleAssignCourseSchema>) => {
      return apiRequest("/api/enrollments/courses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...values,
          status: "assigned", // Default status
          progress: 0,
          assignedBy: user?.id, // Add the assignedBy field
        }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Course assigned successfully",
        description: "The employee has been enrolled in this course",
      });
      setOpen(false);
      individualForm.reset({
        courseId: courseId,
        employeeId: "",
      });

      // Invalidate the course enrollments query to refresh data
      queryClient.invalidateQueries({
        queryKey: [`/api/enrollments/courses/${courseId}`],
      });

      // Call the callback if provided
      if (onAssignmentSuccess) {
        onAssignmentSuccess();
      }
    },
    onError: (error: any) => {
      console.error("Error assigning course:", error);
      toast({
        title: "Failed to assign course",
        description:
          error.message ||
          "There was an error enrolling this employee in the course",
        variant: "destructive",
      });
    },
  });

  // Mutation to assign a course to multiple employees
  const assignMultipleMutation = useMutation({
    mutationFn: async (values: z.infer<typeof multipleAssignCourseSchema>) => {
      // Create a promise for each employee assignment
      const promises = values.employeeIds.map((employeeId) =>
        apiRequest("/api/enrollments/courses", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            courseId: values.courseId,
            employeeId,
            status: "assigned",
            progress: 0,
            assignedBy: user?.id,
          }),
        }),
      );

      // Wait for all assignments to complete
      return Promise.all(promises);
    },
    onSuccess: () => {
      toast({
        title: "Course assigned successfully",
        description: "Multiple employees have been enrolled in this course",
      });
      setOpen(false);
      setSelectedEmployees([]);
      multipleForm.reset({
        courseId: courseId,
        employeeIds: [],
      });

      // Invalidate the course enrollments query to refresh data
      queryClient.invalidateQueries({
        queryKey: [`/api/enrollments/courses/${courseId}`],
      });

      // Call the callback if provided
      if (onAssignmentSuccess) {
        onAssignmentSuccess();
      }
    },
    onError: (error: any) => {
      console.error("Error assigning course to multiple employees:", error);
      toast({
        title: "Failed to assign course",
        description:
          error.message ||
          "There was an error enrolling employees in the course",
        variant: "destructive",
      });
    },
  });

  // Mutation to assign a course to a cohort
  const assignCohortMutation = useMutation({
    mutationFn: async (values: z.infer<typeof cohortAssignCourseSchema>) => {
      // Get all employees in the selected cohort
      const selectedCohort = cohorts.find((c) => c.id === values.cohortId);

      if (
        !selectedCohort ||
        !selectedCohort.employeeIds ||
        selectedCohort.employeeIds.length === 0
      ) {
        throw new Error("No employees found in the selected cohort");
      }

      // Create a promise for each employee assignment
      const promises = selectedCohort.employeeIds.map((employeeId: string) =>
        apiRequest("/api/enrollments/courses", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            courseId: values.courseId,
            employeeId,
            status: "assigned",
            progress: 0,
            assignedBy: user?.id,
          }),
        }),
      );

      // Wait for all assignments to complete
      return Promise.all(promises);
    },
    onSuccess: () => {
      toast({
        title: "Course assigned to cohort successfully",
        description:
          "All employees in the cohort have been enrolled in this course",
      });
      setOpen(false);
      cohortForm.reset({
        courseId: courseId,
        cohortId: undefined as unknown as number,
      });

      // Invalidate the course enrollments query to refresh data
      queryClient.invalidateQueries({
        queryKey: [`/api/enrollments/courses/${courseId}`],
      });

      // Call the callback if provided
      if (onAssignmentSuccess) {
        onAssignmentSuccess();
      }
    },
    onError: (error: any) => {
      console.error("Error assigning course to cohort:", error);
      toast({
        title: "Failed to assign course to cohort",
        description:
          error.message ||
          "There was an error enrolling the cohort in the course",
        variant: "destructive",
      });
    },
  });

  const onSubmitIndividual = (
    values: z.infer<typeof singleAssignCourseSchema>,
  ) => {
    assignIndividualMutation.mutate(values);
  };

  const onSubmitMultiple = (
    values: z.infer<typeof multipleAssignCourseSchema>,
  ) => {
    assignMultipleMutation.mutate(values);
  };

  const onSubmitCohort = (values: z.infer<typeof cohortAssignCourseSchema>) => {
    assignCohortMutation.mutate(values);
  };

  const handleEmployeeSelect = (employeeId: string, isChecked: boolean) => {
    if (isChecked) {
      const newSelected = [...selectedEmployees, employeeId];
      setSelectedEmployees(newSelected);
      multipleForm.setValue("employeeIds", newSelected);
    } else {
      const newSelected = selectedEmployees.filter((id) => id !== employeeId);
      setSelectedEmployees(newSelected);
      multipleForm.setValue("employeeIds", newSelected);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button id="assign-course-dialog">
          <UserPlus className="mr-2 h-4 w-4" />
          Enroll Employees
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>Assign Course</DialogTitle>
          <DialogDescription>
            Enroll employees or cohorts in this course.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          defaultValue="individual"
          value={assignmentType}
          onValueChange={(value) =>
            setAssignmentType(value as "individual" | "multiple" | "cohort")
          }
          className="mt-4"
        >
          <TabsList className="w-full mb-4">
            <TabsTrigger value="individual" className="w-full">Individual</TabsTrigger>
            <TabsTrigger value="multiple" className="w-full">Multiple</TabsTrigger>
            {user.isAdmin && <TabsTrigger value="cohort" className="w-full">Cohort</TabsTrigger>}
          </TabsList>

          <TabsContent value="individual">
            <Form {...individualForm}>
              <form
                onSubmit={individualForm.handleSubmit(onSubmitIndividual)}
                className="space-y-4"
              >
                <FormField
                  control={individualForm.control}
                  name="employeeId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Employee</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select employee" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {loadingEmployees ? (
                            <div className="flex justify-center p-2">
                              <Loader2 className="h-4 w-4 animate-spin" />
                            </div>
                          ) : (
                            <>
                              {employees.length > 0 ? (
                                employees.map((employee) => (
                                  <SelectItem
                                    key={employee.employeeId}
                                    value={employee.employeeId}
                                  >
                                    {employee.firstName} {employee.lastName}
                                  </SelectItem>
                                ))
                              ) : (
                                <SelectItem value="none">
                                  No employees found
                                </SelectItem>
                              )}
                            </>
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline" type="button">
                      Cancel
                    </Button>
                  </DialogClose>
                  <Button
                    type="submit"
                    disabled={assignIndividualMutation.isPending}
                  >
                    {assignIndividualMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Assign Course
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="multiple">
            <Form {...multipleForm}>
              <form
                onSubmit={multipleForm.handleSubmit(onSubmitMultiple)}
                className="space-y-4"
              >
                <FormField
                  control={multipleForm.control}
                  name="employeeIds"
                  render={() => (
                    <FormItem>
                      <FormLabel>Select Employees</FormLabel>
                      <FormDescription>
                        Choose multiple employees to assign this course to.
                      </FormDescription>
                      <ScrollArea className="h-[200px] border rounded-md p-2">
                        <div className="space-y-2">
                          {loadingEmployees ? (
                            <div className="flex justify-center p-4">
                              <Loader2 className="h-6 w-6 animate-spin" />
                            </div>
                          ) : employees.length > 0 ? (
                            employees.map((employee) => (
                              <div
                                key={employee.employeeId}
                                className="flex items-center space-x-2"
                              >
                                <Checkbox
                                  id={`employee-${employee.employeeId}`}
                                  checked={selectedEmployees.includes(
                                    employee.employeeId,
                                  )}
                                  onCheckedChange={(checked) =>
                                    handleEmployeeSelect(
                                      employee.employeeId,
                                      checked === true,
                                    )
                                  }
                                />
                                <label
                                  htmlFor={`employee-${employee.employeeId}`}
                                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                >
                                  {employee.firstName} {employee.lastName}
                                </label>
                              </div>
                            ))
                          ) : (
                            <div className="text-center text-muted-foreground">
                              No employees found
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {selectedEmployees.length > 0 && (
                          <div className="text-sm text-muted-foreground mb-1">
                            Selected: {selectedEmployees.length} employees
                          </div>
                        )}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline" type="button">
                      Cancel
                    </Button>
                  </DialogClose>
                  <Button
                    type="submit"
                    disabled={
                      assignMultipleMutation.isPending ||
                      selectedEmployees.length === 0
                    }
                  >
                    {assignMultipleMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Assign to {selectedEmployees.length} Employees
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="cohort">
            <Form {...cohortForm}>
              <form
                onSubmit={cohortForm.handleSubmit(onSubmitCohort)}
                className="space-y-4"
              >
                <FormField
                  control={cohortForm.control}
                  name="cohortId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Employee Cohort</FormLabel>
                      <Select
                        onValueChange={(value) =>
                          field.onChange(parseInt(value))
                        }
                        value={field.value ? field.value.toString() : undefined}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select cohort" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {loadingCohorts ? (
                            <div className="flex justify-center p-2">
                              <Loader2 className="h-4 w-4 animate-spin" />
                            </div>
                          ) : (
                            <>
                              {cohorts.length > 0 ? (
                                cohorts.map((cohort) => (
                                  <SelectItem
                                    key={cohort.id}
                                    value={cohort.id.toString()}
                                  >
                                    {cohort.name} (
                                    {cohort.employeeIds?.length || 0} employees)
                                  </SelectItem>
                                ))
                              ) : (
                                <SelectItem value="none">
                                  No cohorts found
                                </SelectItem>
                              )}
                            </>
                          )}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        The course will be assigned to all employees in the
                        selected cohort.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline" type="button">
                      Cancel
                    </Button>
                  </DialogClose>
                  <Button
                    type="submit"
                    disabled={assignCohortMutation.isPending}
                  >
                    {assignCohortMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Assign to Cohort
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default AssignCourseForm;
