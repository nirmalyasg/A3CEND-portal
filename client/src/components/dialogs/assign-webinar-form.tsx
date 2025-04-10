import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Users } from "lucide-react";

const assignWebinarSchema = z.object({
  employeeIds: z.array(z.string()).min(1, "Please select at least one employee"),
});

type AssignWebinarFormProps = {
  webinarId: number;
};

export function AssignWebinarForm({ webinarId }: AssignWebinarFormProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: employees, isLoading: employeesLoading } = useQuery<any[]>({
    queryKey: ['/api/employees'],
  });

  const form = useForm<z.infer<typeof assignWebinarSchema>>({
    resolver: zodResolver(assignWebinarSchema),
    defaultValues: {
      employeeIds: [],
    },
  });

  const assignMutation = useMutation({
    mutationFn: async (data: { webinarId: number; employeeIds: string[] }) => {
      const response = await fetch(`/api/webinars/${data.webinarId}/assign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          employeeIds: data.employeeIds.map((id) => id),
        }),
      });
      if (!response.ok) {
        throw new Error("Failed to assign webinar");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Webinar assigned successfully",
        description: "The webinar has been assigned to the selected employees",
      });
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: [`/api/webinars/${webinarId}`] });
      form.reset({ employeeIds: [] });
    },
    onError: (error) => {
      toast({
        title: "Failed to assign webinar",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });

  function onSubmit(values: z.infer<typeof assignWebinarSchema>) {
    assignMutation.mutate({
      webinarId,
      employeeIds: values.employeeIds,
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <Users className="mr-2 h-4 w-4" />
          Assign Participants
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Assign Webinar to Employees</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="employeeIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Employees</FormLabel>
                  <div className="flex flex-col gap-2">
                    <Select
                      onValueChange={(value) => {
                        if (!field.value.includes(value)) {
                          field.onChange([...field.value, value]);
                        }
                      }}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select employee" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {employees?.map((employee) => (
                          <SelectItem
                            key={employee.id}
                            value={employee.id.toString()}
                          >
                            {employee.firstName} {employee.lastName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {field.value.map((employeeId) => {
                        const employee = employees?.find(
                          (e) => e.id.toString() === employeeId
                        );
                        return employee ? (
                          <Badge
                            key={employeeId}
                            variant="secondary"
                            className="cursor-pointer"
                            onClick={() => {
                              field.onChange(
                                field.value.filter((id) => id !== employeeId)
                              );
                            }}
                          >
                            {employee.firstName} {employee.lastName} ×
                          </Badge>
                        ) : null;
                      })}
                    </div>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full">
              Assign Webinar
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}