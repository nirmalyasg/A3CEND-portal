import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { MultiSelect, type Option } from "@/components/ui/multi-select";
import { Loader2 } from "lucide-react";

// Define the schema for the assignment form
const assignWebinarSchema = z.object({
  attendees: z.array(z.string()).min(1, "Select at least one attendee"),
  cohorts: z.array(z.string()).default([]),
  sendCalendarInvites: z.boolean().default(true),
});

type AssignWebinarFormData = z.infer<typeof assignWebinarSchema>;

export interface AssignWebinarFormProps {
  webinarId: number;
  title: string;
  employeeOptions: Option[];
  cohortOptions: Option[];
  onSuccess: () => void;
  onCancel: () => void;
}

export function AssignWebinarForm({
  webinarId,
  title,
  employeeOptions,
  cohortOptions,
  onSuccess,
  onCancel,
}: AssignWebinarFormProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<AssignWebinarFormData>({
    resolver: zodResolver(assignWebinarSchema),
    defaultValues: {
      attendees: [],
      cohorts: [],
      sendCalendarInvites: true,
    },
  });

  const assignMutation = useMutation({
    mutationFn: async (data: AssignWebinarFormData) => {
      // Convert string IDs to numbers for the API
      const attendeeIds = data.attendees.map(id => parseInt(id));
      const cohortIds = data.cohorts.map(id => parseInt(id));
      
      const response = await fetch(`/api/webinars/${webinarId}/assign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          attendees: attendeeIds,
          cohorts: cohortIds,
          sendCalendarInvites: data.sendCalendarInvites,
          assignedBy: user?.id,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to assign webinar");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webinars"] });
      queryClient.invalidateQueries({ queryKey: ["/api/webinars", webinarId] });
      queryClient.invalidateQueries({ queryKey: ["/api/enrollments"] });
      toast({ title: "Webinar assigned successfully" });
      onSuccess();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to assign webinar",
        description: error.message,
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsSubmitting(false);
    },
  });

  const onSubmit = (data: AssignWebinarFormData) => {
    setIsSubmitting(true);
    assignMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-2">
          <h3 className="text-lg font-medium">Assign Webinar: {title}</h3>
          <p className="text-sm text-muted-foreground">
            Assign this webinar to individuals or cohorts
          </p>
        </div>

        <FormField
          control={form.control}
          name="attendees"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Individual Attendees</FormLabel>
              <FormControl>
                <MultiSelect
                  options={employeeOptions}
                  selected={field.value}
                  onChange={field.onChange}
                  placeholder="Select employees..."
                  className="min-h-10"
                />
              </FormControl>
              <FormDescription>
                Select specific employees to attend this webinar
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {cohortOptions.length > 0 && (
          <FormField
            control={form.control}
            name="cohorts"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cohorts</FormLabel>
                <FormControl>
                  <MultiSelect
                    options={cohortOptions}
                    selected={field.value}
                    onChange={field.onChange}
                    placeholder="Select cohorts..."
                    className="min-h-10"
                  />
                </FormControl>
                <FormDescription>
                  Assign this webinar to entire cohorts
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <FormField
          control={form.control}
          name="sendCalendarInvites"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Send Calendar Invites</FormLabel>
                <FormDescription>
                  Send calendar invites to all attendees
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        <div className="flex justify-end space-x-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Assigning...
              </>
            ) : (
              "Assign Webinar"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}