import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Coach, Skill, CoachCohort, insertCoachCohortSchema, insertCoachSchema } from "@shared/schema";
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

const LOCATION_PREFERENCES = ["remote", "in-person", "hybrid"] as const;
const LANGUAGES = ["English", "Spanish", "French", "German", "Chinese", "Japanese"] as const;
const EXPERTISE_AREAS = ["Leadership", "Communication", "Technical Skills", "Project Management", "Soft Skills"] as const;
const CERTIFICATION_TYPES = ["ICF", "EMCC", "AC", "Other"] as const;

export default function CoachingAdminPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [addCoachOpen, setAddCoachOpen] = useState(false);

  // Queries
  const { data: coaches, isLoading: loadingCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
  });

  const { data: skills, isLoading: loadingSkills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
  });

  const { data: cohorts, isLoading: loadingCohorts } = useQuery<CoachCohort[]>({
    queryKey: ["/api/coach-cohorts"],
  });

  // Forms
  const cohortForm = useForm({
    resolver: zodResolver(insertCoachCohortSchema),
    defaultValues: {
      name: "",
      description: "",
      competencyAreas: [],
      locationPreference: "remote",
      costRange: {
        min: 0,
        max: 0,
        currency: "USD"
      },
      isActive: true,
    },
  });

  const coachForm = useForm({
    resolver: zodResolver(insertCoachSchema),
    defaultValues: {
      userId: Math.floor(Math.random() * 1000), // For testing only
      name: "",
      bio: "",
      location: "",
      profileImage: "",
      certifications: [],
      accreditations: [],
      languages: [],
      expertise: [],
      hourlyRate: 0,
      currency: "USD",
      isActive: true,
    },
  });

  // Mutations
  const createCohortMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log("Creating cohort with data:", data);
      const response = await apiRequest("POST", "/api/coach-cohorts", data);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create cohort");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coach-cohorts"] });
      setOpen(false);
      cohortForm.reset();
      toast({ title: "Coach cohort created successfully" });
    },
    onError: (error: Error) => {
      console.error("Cohort creation error:", error);
      toast({
        title: "Failed to create cohort",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createCoachMutation = useMutation({
    mutationFn: async (data: any) => {
      // Transform the data to match the expected format
      const coachData = {
        userId: data.userId,
        name: data.name,
        bio: data.bio,
        location: data.location,
        profileImage: data.profileImage,
        certifications: data.certifications || [],
        accreditations: data.accreditations || [],
        languages: data.languages || [],
        expertiseAreas: data.expertise || [],
        hourlyRate: Number(data.hourlyRate),
        currency: data.currency,
        isActive: true,
        availabilitySchedule: [{
          day: "monday",
          slots: [{ start: "09:00", end: "17:00" }]
        }]
      };

      console.log("Creating coach with data:", coachData);

      try {
        const response = await fetch('/api/coaches', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(coachData),
        });

        // Log the raw response for debugging
        const responseText = await response.text();
        console.log('Raw server response:', responseText);

        if (!response.ok) {
          throw new Error(responseText || 'Failed to create coach');
        }

        // Try to parse the response as JSON
        try {
          return JSON.parse(responseText);
        } catch (parseError) {
          console.error('JSON parse error:', parseError);
          throw new Error('Invalid server response format');
        }
      } catch (error: any) {
        console.error('Coach creation error:', error);
        throw new Error(error.message || 'Failed to create coach');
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

  if (loadingCoaches || loadingSkills || loadingCohorts) {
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
            <p className="text-muted-foreground">Manage coach cohorts and assignments</p>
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
                  <form onSubmit={coachForm.handleSubmit((data) => createCoachMutation.mutate(data))} className="space-y-4">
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
                      name="profileImage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Profile Image URL</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="https://example.com/profile-image.jpg" />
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
                          <Select
                            onValueChange={(value) => field.onChange([value])}
                          >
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
                            <Input {...field} placeholder="PCC, ACC (comma-separated)"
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
                          <Select
                            onValueChange={(value) => field.onChange([value])}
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
                          <Select
                            onValueChange={(value) => field.onChange([value])}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select expertise areas" />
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
                          <FormLabel>Hourly Rate</FormLabel>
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

            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Cohort
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create Coach Cohort</DialogTitle>
                </DialogHeader>
                <Form {...cohortForm}>
                  <form onSubmit={cohortForm.handleSubmit((data) => createCohortMutation.mutate(data))} className="space-y-4">
                    <FormField
                      control={cohortForm.control}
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
                      control={cohortForm.control}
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
                      control={cohortForm.control}
                      name="competencyAreas"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Competency Areas</FormLabel>
                          <Select
                            onValueChange={(value) => {
                              const selectedValues = value.split(',').map(Number);
                              field.onChange(selectedValues);
                            }}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select skills" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {skills?.map((skill) => (
                                <SelectItem key={skill.id} value={String(skill.id)}>
                                  {skill.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={cohortForm.control}
                      name="locationPreference"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location Preference</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select location preference" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {LOCATION_PREFERENCES.map((loc) => (
                                <SelectItem key={loc} value={loc}>
                                  {loc.charAt(0).toUpperCase() + loc.slice(1)}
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
                        control={cohortForm.control}
                        name="costRange.min"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Minimum Cost</FormLabel>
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
                      <FormField
                        control={cohortForm.control}
                        name="costRange.max"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Maximum Cost</FormLabel>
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
                    </div>
                    <Button type="submit" disabled={createCohortMutation.isPending}>
                      {createCohortMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Create Cohort
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Tabs defaultValue="cohorts" className="space-y-4">
          <TabsList>
            <TabsTrigger value="cohorts">Cohorts</TabsTrigger>
            <TabsTrigger value="coaches">Coaches</TabsTrigger>
          </TabsList>

          <TabsContent value="cohorts">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {cohorts?.map((cohort) => (
                <Card key={cohort.id} className="flex flex-col">
                  <CardHeader>
                    <CardTitle>{cohort.name}</CardTitle>
                    <CardDescription>{cohort.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm">
                        <span className="font-medium">Location:</span>{" "}
                        {cohort.locationPreference}
                      </p>
                      {cohort.costRange && (
                        <p className="text-sm">
                          <span className="font-medium">Cost Range:</span>{" "}
                          {cohort.costRange.min} - {cohort.costRange.max} {cohort.costRange.currency}
                        </p>
                      )}
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <span className="text-sm">0 Coaches Assigned</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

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