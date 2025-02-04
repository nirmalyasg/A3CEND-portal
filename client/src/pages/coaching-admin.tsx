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
import { Loader2, Plus, Users } from "lucide-react";

const LANGUAGES = ["English", "Spanish", "French", "German", "Chinese", "Japanese"] as const;
const EXPERTISE_AREAS = ["Leadership", "Communication", "Technical Skills", "Project Management", "Soft Skills"] as const;
const CERTIFICATION_TYPES = ["ICF", "EMCC", "AC", "Other"] as const;

export default function CoachingAdminPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [addCoachOpen, setAddCoachOpen] = useState(false);

  // Queries
  const { data: coaches, isLoading: loadingCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
  });

  // Form
  const coachForm = useForm({
    resolver: zodResolver(insertCoachSchema),
    defaultValues: {
      name: "",
      bio: "",
      location: "",
      profileImage: "",
      certifications: [],
      accreditations: [],
      languages: [],
      expertise: [],
      hourlyRate: 0,
    },
  });

  // Mutation
  const createCoachMutation = useMutation({
    mutationFn: async (data: any) => {
      const coachData = {
        name: data.name,
        bio: data.bio,
        location: data.location,
        profileImage: data.profileImage || "",
        certifications: Array.isArray(data.certifications) ? data.certifications : [data.certifications],
        accreditations: Array.isArray(data.accreditations) ? data.accreditations : data.accreditations.split(',').map((s: string) => s.trim()),
        languages: Array.isArray(data.languages) ? data.languages : [data.languages],
        expertiseAreas: Array.isArray(data.expertise) ? data.expertise : [data.expertise],
        hourlyRate: Number(data.hourlyRate),
        currency: "USD",
        isActive: true
      };

      console.log("Submitting coach data:", coachData);

      try {
        const response = await fetch('/api/coaches', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(coachData)
        });

        const responseText = await response.text();
        console.log("Server response:", responseText);

        if (!response.ok) {
          throw new Error(responseText || "Failed to create coach");
        }

        try {
          return JSON.parse(responseText);
        } catch (e) {
          console.error("Failed to parse response:", e);
          throw new Error("Invalid response format from server");
        }
      } catch (error: any) {
        console.error("Coach creation error:", error);
        throw new Error(error.message || "Failed to create coach");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaches"] });
      setAddCoachOpen(false);
      coachForm.reset();
      toast({ title: "Coach profile created successfully" });
    },
    onError: (error: Error) => {
      console.error("Coach creation error:", error);
      toast({
        title: "Failed to create coach profile",
        description: error.message,
        variant: "destructive",
      });
    },
  });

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

  const onSubmit = async (data: any) => {
    try {
      await createCoachMutation.mutateAsync(data);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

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
                <Button variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Coach
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add New Coach</DialogTitle>
                </DialogHeader>
                <Form {...coachForm}>
                  <form onSubmit={coachForm.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={coachForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter coach's full name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={coachForm.control}
                      name="bio"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bio</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder="Coach's professional background and expertise..." />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={coachForm.control}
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
                      control={coachForm.control}
                      name="certifications"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Certifications</FormLabel>
                          <Select onValueChange={(value) => field.onChange([value])}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select certification" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {CERTIFICATION_TYPES.map((cert) => (
                                <SelectItem key={cert} value={cert}>
                                  {cert}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={coachForm.control}
                      name="accreditations"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Accreditations</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="PCC, ACC (comma-separated)"
                              onChange={(e) => field.onChange(e.target.value.split(',').map(s => s.trim()))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={coachForm.control}
                      name="languages"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Languages</FormLabel>
                          <Select onValueChange={(value) => field.onChange([value])}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select language" />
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
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={coachForm.control}
                      name="expertise"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Areas of Expertise</FormLabel>
                          <Select onValueChange={(value) => field.onChange([value])}>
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
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={coachForm.control}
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
                    <CardTitle>{coach.name || 'Unnamed Coach'}</CardTitle>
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