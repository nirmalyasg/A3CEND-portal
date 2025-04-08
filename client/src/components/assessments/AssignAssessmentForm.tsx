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

// Define the schema for assessment assignment
const assignAssessmentSchema = z.object({
  assessmentId: z.number(),
  assignedToUserId: z.number(),
  expiresAt: z.string().optional(),
});

type AssignAssessmentFormProps = {
  assessmentId: number;
  onAssignmentSuccess?: () => void;
};

const AssignAssessmentForm = ({ assessmentId, onAssignmentSuccess }: AssignAssessmentFormProps) => {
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
    resolver: zodResolver(assignAssessmentSchema),
    defaultValues: {
      assessmentId: assessmentId,
      assignedToUserId: 0,
      expiresAt: '',
    },
  });

  const assignMutation = useMutation({
    mutationFn: async (data: z.infer<typeof assignAssessmentSchema>) => {
      // Convert date string to proper format if provided
      const formattedData = {
        ...data,
        expiresAt: data.expiresAt ? new Date(data.expiresAt).toISOString() : null
      };
      
      const response = await fetch('/api/assessments-360/assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formattedData),
        credentials: 'include'
      });
      
      const jsonResponse = await response.json();
      
      if (!response.ok || !jsonResponse.success) {
        console.error('Assignment error response:', jsonResponse);
        throw new Error(jsonResponse.error || 'Failed to assign assessment');
      }
      
      return jsonResponse;
    },
    onSuccess: (data) => {
      toast({ title: 'Assessment assigned successfully' });
      setOpen(false);
      
      if (onAssignmentSuccess) {
        onAssignmentSuccess();
      }
      
      // Navigate to the assignment page with the correct assignment ID from the response
      const newAssignmentId = data?.data?.id;
      if (newAssignmentId) {
        navigate(`/assessment-assignments/${newAssignmentId}`);
      } else {
        console.error('No assignment ID in response:', data);
        // Fallback to showing all assignments
        navigate('/assessments');
      }
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to assign assessment',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: z.infer<typeof assignAssessmentSchema>) => {
    assignMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button id="assign-assessment-dialog">
          <UserPlus className="mr-2 h-4 w-4" />
          Assign to Employee
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Assessment</DialogTitle>
          <DialogDescription>
            Select an employee to complete this assessment. For 360-degree assessments, they can invite others for feedback.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="assignedToUserId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Employee</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(parseInt(value))}
                    defaultValue={field.value.toString()}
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
                      ) : employees && employees.length > 0 ? (
                        // Show employees from HRMS profiles if available
                        employees.map((employee: any) => (
                          <SelectItem 
                            key={employee.userId} 
                            value={employee.userId?.toString() || "0"}
                            disabled={!employee.userId}
                          >
                            {employee.firstName} {employee.lastName} ({employee.employeeId})
                          </SelectItem>
                        ))
                      ) : (
                        // Fallback to regular users if no employees
                        users?.map((user: any) => (
                          <SelectItem key={user.id} value={user.id.toString()}>
                            {user.displayName || user.username}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="expiresAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Expiration Date (Optional)</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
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
                Assign Assessment
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AssignAssessmentForm;