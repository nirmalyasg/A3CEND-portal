import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import type { CoachCohort } from "@shared/schema";

const editCohortSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string(),
  locationPreference: z.string(),
  isActive: z.boolean().optional(),
  costRange: z.object({
    min: z.number(),
    max: z.number(),
    currency: z.string()
  }).optional()
});

type EditCohortFormData = z.infer<typeof editCohortSchema>;

export default function EditCoachCohortPage({ params }: { params: { id: string } }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const cohortId = parseInt(params.id);

  // Fetch existing cohort data
  const { data: cohort, isLoading } = useQuery<CoachCohort>({
    queryKey: [`/api/coach-cohorts/${cohortId}`],
    enabled: !isNaN(cohortId),
  });

  const form = useForm<EditCohortFormData>({
    resolver: zodResolver(editCohortSchema),
    defaultValues: {
      name: cohort?.name || "",
      description: cohort?.description || "",
      locationPreference: cohort?.locationPreference || "",
      isActive: cohort?.isActive,
      costRange: cohort?.costRange
    }
  });

  const updateCohortMutation = useMutation({
    mutationFn: async (data: EditCohortFormData) => {
      return apiRequest(`/api/coach-cohorts/${cohortId}`, {
        method: "PATCH",
        data
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coach-cohorts"] });
      queryClient.invalidateQueries({ queryKey: [`/api/coach-cohorts/${cohortId}`] });
      toast({
        title: "Success",
        description: "Cohort updated successfully",
      });
      setLocation("/coaching/cohorts");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update cohort. Please try again.",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!cohort) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Card>
            <CardHeader>
              <CardTitle>Cohort Not Found</CardTitle>
              <CardDescription>The requested cohort could not be found.</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="p-6 space-y-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/coaching/cohorts">Coach Cohorts</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href={`/coaching/cohorts/${cohortId}`}>{cohort.name}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Edit Cohort</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Card>
          <CardHeader>
            <CardTitle>Edit Cohort</CardTitle>
            <CardDescription>Update the cohort details below</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit((data) => updateCohortMutation.mutate(data))} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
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
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setLocation(`/coaching/cohorts/${cohortId}`)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updateCohortMutation.isPending}>
                    {updateCohortMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Save Changes
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </ModernDashboardLayout>
  );
}
