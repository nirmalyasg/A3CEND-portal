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
  FormMessage 
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, UserPlus } from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger, 
  DialogDescription,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Define the schema for course enrollment
const assignCourseSchema = z.object({
  courseId: z.number(),
  employeeId: z.string(),
  status: z.string().default("assigned"),
  progress: z.number().default(0),
});

type AssignCourseFormProps = {
  courseId: number;
  onAssignmentSuccess?: () => void;
};

const AssignCourseForm = ({ courseId, onAssignmentSuccess }: AssignCourseFormProps) => {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Fetch all employees to select from
  const { data: employees = [], isLoading: loadingEmployees } = useQuery<any[]>({
    queryKey: ['/api/employees'],
    enabled: !!user?.isAdmin,
  });
  
  // Also fetch regular users as fallback
  const { data: users = [], isLoading: loadingUsers } = useQuery<any[]>({
    queryKey: ['/api/users'],
    enabled: !!user?.isAdmin,
  });

  const form = useForm({
    resolver: zodResolver(assignCourseSchema),
    defaultValues: {
      courseId: courseId,
      employeeId: "",
      status: "assigned",
      progress: 0,
    },
  });

  // Mutation to assign a course to an employee
  const assignMutation = useMutation({
    mutationFn: async (values: z.infer<typeof assignCourseSchema>) => {
      return apiRequest('/api/enrollments/courses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });
    },
    onSuccess: () => {
      toast({
        title: "Course assigned successfully",
        description: "The employee has been enrolled in this course",
      });
      setOpen(false);
      form.reset();
      
      // Invalidate the course enrollments query to refresh data
      queryClient.invalidateQueries({ queryKey: [`/api/enrollments/courses/${courseId}`] });
      
      // Call the callback if provided
      if (onAssignmentSuccess) {
        onAssignmentSuccess();
      }
    },
    onError: (error: any) => {
      console.error("Error assigning course:", error);
      toast({
        title: "Failed to assign course",
        description: error.message || "There was an error enrolling this employee in the course",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: z.infer<typeof assignCourseSchema>) => {
    assignMutation.mutate(values);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button id="assign-course-dialog">
          <UserPlus className="mr-2 h-4 w-4" />
          Enroll Employee
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Course</DialogTitle>
          <DialogDescription>
            Select an employee to enroll in this course.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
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
                      {loadingEmployees || loadingUsers ? (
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
                            users
                              .filter((u) => u.id !== user?.id) // Don't show current user
                              .map((u) => (
                                <SelectItem
                                  key={u.id}
                                  value={u.id.toString()}
                                >
                                  {u.displayName || u.username}
                                </SelectItem>
                              ))
                          )}
                        </>
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="assigned">Assigned</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />


            
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" type="button">Cancel</Button>
              </DialogClose>
              <Button 
                type="submit" 
                disabled={assignMutation.isPending}
              >
                {assignMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Assign Course
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AssignCourseForm;