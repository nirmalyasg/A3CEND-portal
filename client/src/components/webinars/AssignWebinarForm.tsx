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

// Define the schema for webinar enrollment
const assignWebinarSchema = z.object({
  webinarId: z.number(),
  employeeId: z.string(),
  status: z.string().default("registered"),
  attendanceStatus: z.string().optional(),
  feedbackProvided: z.boolean().default(false),
});

type AssignWebinarFormProps = {
  webinarId: number;
  onAssignmentSuccess?: () => void;
};

const AssignWebinarForm = ({ webinarId, onAssignmentSuccess }: AssignWebinarFormProps) => {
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
    resolver: zodResolver(assignWebinarSchema),
    defaultValues: {
      webinarId: webinarId,
      employeeId: "",
      status: "registered",
      attendanceStatus: "",
      feedbackProvided: false,
    },
  });

  // Mutation to assign a webinar to an employee
  const assignMutation = useMutation({
    mutationFn: async (values: z.infer<typeof assignWebinarSchema>) => {
      return apiRequest('/api/enrollments/webinars', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });
    },
    onSuccess: () => {
      toast({
        title: "Webinar assigned successfully",
        description: "The employee has been registered for this webinar",
      });
      setOpen(false);
      form.reset();
      
      // Invalidate the webinar enrollments query to refresh data
      queryClient.invalidateQueries({ queryKey: [`/api/enrollments/webinars/${webinarId}`] });
      
      // Call the callback if provided
      if (onAssignmentSuccess) {
        onAssignmentSuccess();
      }
    },
    onError: (error: any) => {
      console.error("Error assigning webinar:", error);
      toast({
        title: "Failed to assign webinar",
        description: error.message || "There was an error registering this employee for the webinar",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: z.infer<typeof assignWebinarSchema>) => {
    assignMutation.mutate(values);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="mr-2 h-4 w-4" />
          Register Employee
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Register for Webinar</DialogTitle>
          <DialogDescription>
            Select an employee to register for this webinar.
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
                  <FormLabel>Registration Status</FormLabel>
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
                      <SelectItem value="registered">Registered</SelectItem>
                      <SelectItem value="waitlisted">Waitlisted</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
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
                Register Employee
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AssignWebinarForm;