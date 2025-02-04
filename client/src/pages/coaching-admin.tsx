import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Coach, insertCoachSchema } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus } from "lucide-react";

const LANGUAGES = ["English", "Spanish", "French", "German", "Chinese", "Japanese"] as const;
const EXPERTISE_AREAS = ["Leadership", "Communication", "Technical Skills", "Project Management", "Soft Skills"] as const;

export default function CoachingAdminPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [addCoachOpen, setAddCoachOpen] = useState(false);

  // Queries
  const { data: coaches, isLoading: loadingCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
  });

  // Form
  const form = useForm({
    resolver: zodResolver(insertCoachSchema),
    defaultValues: {
      userId: user?.id,
      name: user?.displayName || "",
      bio: "",
      location: "",
      languages: [],
      expertiseAreas: [],
      hourlyRate: 0,
      currency: "USD",
      isActive: true,
      availabilitySchedule: []
    },
  });

  // Mutation
  const createCoachMutation = useMutation({
    mutationFn: async (data: any) => {
      try {
        if (!user?.id) {
          throw new Error("User not authenticated");
        }

        const coachData = {
          userId: user.id,
          name: data.name,
          bio: data.bio,
          location: data.location,
          languages: data.languages || [],
          expertiseAreas: data.expertiseAreas || [],
          hourlyRate: Number(data.hourlyRate),
          currency: "USD",
          isActive: true,
          availabilitySchedule: [] // Empty initial schedule
        };

        console.log("Submitting coach data:", coachData);

        const response = await apiRequest("POST", "/api/coaches", coachData);
        if (!response.ok) {
          const errorText = await response.text();
          console.error("Server error:", errorText);
          throw new Error(errorText || "Failed to create coach profile");
        }

        const result = await response.json();
        console.log("Server response:", result);
        return result;
      } catch (error: any) {
        console.error("Coach creation error:", error);
        throw new Error(error.message || "Failed to create coach profile");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaches"] });
      setAddCoachOpen(false);
      form.reset();
      toast({ title: "Coach profile created successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create coach profile",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: any) => {
    console.log("Form data submitted:", data);
    try {
      await createCoachMutation.mutateAsync(data);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  if (!user?.isAdmin) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <h1 className="text-2xl font-bold">Access Denied</h1>
          <p>You must be an administrator to view this page.</p>
        </div>
      </DashboardLayout>
    );
  }

  if (loadingCoaches) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Coaching Administration</h1>
            <p className="text-muted-foreground">Manage coaches and their profiles</p>
          </div>
          <div className="space-x-2">
            <Dialog open={addCoachOpen} onOpenChange={setAddCoachOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Coach
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add New Coach</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Coach Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter coach's name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="bio"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bio</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder="Coach's professional background..." />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="City, State, Country" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="languages"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Languages</FormLabel>
                          <Select
                            onValueChange={(value) => {
                              const currentValues = field.value || [];
                              if (!currentValues.includes(value)) {
                                field.onChange([...currentValues, value]);
                              }
                            }}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select languages" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {LANGUAGES.map((lang) => (
                                <SelectItem key={lang} value={lang}>
                                  {lang}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {field.value && field.value.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {field.value.map((lang) => (
                                <div key={lang} className="bg-secondary rounded-full px-3 py-1 text-sm">
                                  {lang}
                                  <button
                                    type="button"
                                    className="ml-2"
                                    onClick={() => {
                                      field.onChange(field.value.filter((l) => l !== lang));
                                    }}
                                  >
                                    ×
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="expertiseAreas"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Areas of Expertise</FormLabel>
                          <Select
                            onValueChange={(value) => {
                              const currentValues = field.value || [];
                              if (!currentValues.includes(value)) {
                                field.onChange([...currentValues, value]);
                              }
                            }}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select expertise" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {EXPERTISE_AREAS.map((area) => (
                                <SelectItem key={area} value={area}>
                                  {area}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {field.value && field.value.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {field.value.map((area) => (
                                <div key={area} className="bg-secondary rounded-full px-3 py-1 text-sm">
                                  {area}
                                  <button
                                    type="button"
                                    className="ml-2"
                                    onClick={() => {
                                      field.onChange(field.value.filter((a) => a !== area));
                                    }}
                                  >
                                    ×
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="hourlyRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Hourly Rate (USD)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" disabled={createCoachMutation.isPending}>
                      {createCoachMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Create Coach Profile
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Tabs defaultValue="coaches" className="space-y-4">
          <TabsList>
            <TabsTrigger value="coaches">Coaches</TabsTrigger>
          </TabsList>

          <TabsContent value="coaches">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {coaches?.map((coach) => (
                <Card key={coach.id}>
                  <CardHeader>
                    <CardTitle>{coach.name}</CardTitle>
                    <CardDescription>{coach.bio}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm">
                        <span className="font-medium">Location:</span> {coach.location}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Rate:</span> {coach.hourlyRate} {coach.currency}/hour
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Languages:</span>{" "}
                        {coach.languages?.join(", ") || "Not specified"}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Expertise:</span>{" "}
                        {coach.expertiseAreas?.join(", ") || "Not specified"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}