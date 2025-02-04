import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Coach, CoachCohort, insertCoachCohortSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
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
import { Loader2, Pencil, UserPlus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const LOCATION_PREFERENCES = ["remote", "in-person", "hybrid"] as const;

export default function CohortDetailsPage() {
  const [, params] = useRoute<{ id: string }>("/cohort/:id");
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [assignCoachDialogOpen, setAssignCoachDialogOpen] = useState(false);
  const [selectedCoaches, setSelectedCoaches] = useState<number[]>([]);

  const cohortId = params ? parseInt(params.id) : null;

  // Query for cohort details including coaches
  const { data: cohort, isLoading: loadingCohort } = useQuery<CoachCohort>({
    queryKey: ["/api/coach-cohorts", cohortId],
    enabled: !!cohortId,
  });

  // Separate query for assigned coaches
  const { data: assignedCoaches, isLoading: loadingCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coach-cohorts", cohortId, "coaches"],
    enabled: !!cohortId,
  });

  // Query for available coaches
  const { data: availableCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
  });

  const form = useForm({
    resolver: zodResolver(insertCoachCohortSchema),
    defaultValues: {
      name: "",
      description: "",
      locationPreference: "remote" as const,
      costRange: {
        min: 0,
        max: 0,
        currency: "USD",
      },
      isActive: true,
    },
  });

  // Update form values when cohort data is loaded
  useEffect(() => {
    if (cohort) {
      form.reset({
        name: cohort.name,
        description: cohort.description || "",
        locationPreference: cohort.locationPreference || "remote",
        costRange: cohort.costRange || {
          min: 0,
          max: 0,
          currency: "USD",
        },
        isActive: cohort.isActive,
      });
    }
  }, [cohort]);

  const updateCohortMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest(
        "PATCH",
        `/api/coach-cohorts/${cohortId}`,
        data
      );
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to update cohort");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coach-cohorts"] });
      setIsEditing(false);
      toast({ title: "Cohort updated successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update cohort",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const assignCoachMutation = useMutation({
    mutationFn: async (data: { coachIds: number[] }) => {
      const response = await apiRequest(
        "POST",
        `/api/coach-cohorts/${cohortId}/coaches`,
        data
      );
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to assign coaches");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coach-cohorts", cohortId] });
      setAssignCoachDialogOpen(false);
      setSelectedCoaches([]);
      toast({ title: "Coaches assigned successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to assign coaches",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCoachSelection = (coachId: string) => {
    const id = parseInt(coachId);
    setSelectedCoaches((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const onSubmit = async (data: any) => {
    try {
      await updateCohortMutation.mutateAsync(data);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  if (loadingCohort) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!cohort) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <h1 className="text-2xl font-bold">Cohort not found</h1>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">{cohort.name}</h1>
            <p className="text-muted-foreground">
              Manage cohort details and assigned coaches
            </p>
          </div>
          <Button onClick={() => setIsEditing(!isEditing)}>
            <Pencil className="mr-2 h-4 w-4" />
            {isEditing ? "Cancel Edit" : "Edit Cohort"}
          </Button>
        </div>

        {isEditing ? (
          <Card>
            <CardHeader>
              <CardTitle>Edit Cohort Details</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <Form {...form}>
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
                                {pref.charAt(0).toUpperCase() + pref.slice(1)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="costRange.min"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Minimum Cost (USD)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              {...field}
                              onChange={(e) =>
                                field.onChange(Number(e.target.value))
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="costRange.max"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Maximum Cost (USD)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              {...field}
                              onChange={(e) =>
                                field.onChange(Number(e.target.value))
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={updateCohortMutation.isPending}
                  >
                    {updateCohortMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Save Changes
                  </Button>
                </Form>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Cohort Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-muted-foreground">{cohort.description}</p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Location Preference</h3>
                <p className="capitalize">{cohort.locationPreference}</p>
              </div>
              {cohort.costRange && (
                <div>
                  <h3 className="font-semibold mb-2">Cost Range</h3>
                  <p>
                    {cohort.costRange.min} - {cohort.costRange.max}{" "}
                    {cohort.costRange.currency}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Assigned Coaches</CardTitle>
              <Dialog
                open={assignCoachDialogOpen}
                onOpenChange={setAssignCoachDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Assign Coaches
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Assign Coaches to Cohort</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <FormLabel>Select Coaches</FormLabel>
                      <Select onValueChange={handleCoachSelection}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select coaches" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableCoaches?.map((coach) => (
                            <SelectItem
                              key={coach.id}
                              value={coach.id.toString()}
                            >
                              {coach.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {selectedCoaches.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {selectedCoaches.map((coachId) => {
                          const coach = availableCoaches?.find((c) => c.id === coachId);
                          return (
                            <Badge
                              key={coachId}
                              variant="secondary"
                              className="flex items-center gap-1"
                            >
                              {coach?.name}
                              <button
                                type="button"
                                onClick={() =>
                                  handleCoachSelection(coachId.toString())
                                }
                                className="ml-1 hover:text-destructive"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          );
                        })}
                      </div>
                    )}

                    <Button
                      onClick={() => {
                        if (selectedCoaches.length) {
                          assignCoachMutation.mutate({
                            coachIds: selectedCoaches,
                          });
                        }
                      }}
                      disabled={
                        assignCoachMutation.isPending || !selectedCoaches.length
                      }
                    >
                      {assignCoachMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Assign Selected Coaches
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {loadingCoaches ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : assignedCoaches && assignedCoaches.length > 0 ? (
                assignedCoaches.map((coach) => (
                  <Card key={coach.id}>
                    <CardHeader>
                      <CardTitle>{coach.name}</CardTitle>
                      <CardDescription>{coach.bio}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <p className="text-sm">
                          <span className="font-medium">Location:</span>{" "}
                          {coach.location}
                        </p>
                        <p className="text-sm">
                          <span className="font-medium">Rate:</span>{" "}
                          {coach.hourlyRate} {coach.currency}/hour
                        </p>
                        {coach.expertiseAreas && (
                          <div className="flex flex-wrap gap-2">
                            {coach.expertiseAreas.map((area) => (
                              <Badge key={area} variant="secondary">
                                {area}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <p className="text-muted-foreground text-center py-4">
                  No coaches assigned yet
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}