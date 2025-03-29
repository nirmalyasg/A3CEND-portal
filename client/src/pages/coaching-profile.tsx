import { useQuery, useMutation } from "@tanstack/react-query";
import { Coach } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, Briefcase, MapPin, Clock, Edit, Save, X, Upload } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";

export default function CoachingProfilePage({ params }: { params?: { id: string } }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const routeParams = useParams();
  const coachId = routeParams?.id ? parseInt(routeParams.id as string) : params?.id ? parseInt(params.id) : NaN;
  
  console.log("CoachingProfilePage - Route params:", routeParams);
  console.log("CoachingProfilePage - Coach ID:", coachId);
  
  const [isEditing, setIsEditing] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: coach, isLoading } = useQuery<Coach>({
    queryKey: [`/api/coaches/${coachId}`],
    enabled: !isNaN(coachId),
  });

  const { data: coachTopics } = useQuery({
    queryKey: [`/api/coaches/${coachId}/topics`],
    enabled: !isNaN(coachId),
  });
  
  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      bio: "",
      location: "",
      expertiseAreas: [] as string[],
      languages: [] as string[],
      availability: {
        generalAvailability: "",
        timezone: "UTC",
        availabilitySlots: [] as any[],
        recurringAvailability: [] as any[]
      }
    }
  });
  
  // Update the form values when the coach data is loaded
  useEffect(() => {
    if (coach) {
      form.reset({
        name: coach.name,
        email: coach.email,
        bio: coach.bio,
        location: coach.location,
        expertiseAreas: coach.expertiseAreas || [],
        languages: coach.languages || [],
        availability: {
          generalAvailability: coach.availability?.generalAvailability || "",
          timezone: coach.availability?.timezone || "UTC",
          availabilitySlots: coach.availability?.availabilitySlots || [],
          recurringAvailability: coach.availability?.recurringAvailability || []
        }
      });
    }
  }, [coach, form]);
  
  const updateCoachMutation = useMutation({
    mutationFn: async (data: any) => {
      // The apiRequest function already handles error responses and JSON conversion
      return await apiRequest(`/api/coaches/${coachId}`, {
        method: "PUT",
        body: JSON.stringify(data),
        headers: {
          "Content-Type": "application/json"
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/coaches/${coachId}`] });
      setIsEditing(false);
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update profile",
        variant: "destructive"
      });
    }
  });
  
  const uploadImageMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      // The apiRequest function already handles error responses and JSON conversion
      return await apiRequest(`/api/coaches/${coachId}/profile-image`, {
        method: "POST",
        body: formData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/coaches/${coachId}`] });
      setUploadModalOpen(false);
      toast({
        title: "Image uploaded",
        description: "Profile image has been updated successfully."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload image",
        variant: "destructive"
      });
    }
  });
  
  const onSubmit = (data: any) => {
    updateCoachMutation.mutateAsync(data);
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append("file", file);
    uploadImageMutation.mutateAsync(formData);
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!coach) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/coaching")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Coaching
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Coach not found</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <Button
          variant="ghost"
          onClick={() => navigate("/coaching")}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Coaching
        </Button>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={coach.profileImage || undefined} alt={coach.name} />
                  <AvatarFallback>{coach.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                </Avatar>
                {(user?.isAdmin || user?.id === coach.userId) && (
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="absolute -bottom-2 -right-2 rounded-full" 
                    onClick={handleUploadClick}
                  >
                    <Upload className="h-4 w-4" />
                  </Button>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  accept="image/*" 
                  onChange={handleFileChange} 
                  className="hidden" 
                />
              </div>
              <div>
                <h1 className="text-3xl font-bold">{coach.name}</h1>
                <p className="text-muted-foreground">Coach</p>
                {user?.isAdmin && (
                  <p className="text-sm text-muted-foreground">{coach.email}</p>
                )}
              </div>
            </div>
            
            {(user?.isAdmin || user?.id === coach.userId) && (
              <Button 
                variant="outline"
                onClick={() => setIsEditing(true)}
                className="flex items-center"
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit Profile
              </Button>
            )}
          </div>

          {isEditing ? (
            <Card>
              <CardHeader>
                <CardTitle>Edit Profile</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                    
                    {user?.isAdmin && (
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input {...field} type="email" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    
                    <FormField
                      control={form.control}
                      name="bio"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bio</FormLabel>
                          <FormControl>
                            <Textarea {...field} rows={5} />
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
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="expertiseAreas"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Expertise Areas</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="E.g. Leadership, Communication, Strategy (comma separated)"
                              value={field.value.join(", ")} 
                              onChange={(e) => field.onChange(
                                e.target.value.split(",").map(area => area.trim()).filter(Boolean)
                              )} 
                            />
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
                          <FormControl>
                            <Input 
                              placeholder="E.g. English, Spanish, French (comma separated)"
                              value={field.value.join(", ")} 
                              onChange={(e) => field.onChange(
                                e.target.value.split(",").map(lang => lang.trim()).filter(Boolean)
                              )} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    {/* Availability Section */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Availability</h3>
                      
                      <div className="space-y-4">
                        <FormLabel>General Availability Description</FormLabel>
                        <Textarea 
                          placeholder="E.g. Available weekdays 9am-5pm EST, or by appointment"
                          value={form.watch('availability.generalAvailability') || ''}
                          onChange={(e) => {
                            const availability = form.getValues('availability') || {};
                            form.setValue('availability', {
                              ...availability,
                              generalAvailability: e.target.value
                            });
                          }}
                        />
                      </div>
                      
                      <div className="space-y-4">
                        <FormLabel>Timezone</FormLabel>
                        <Select
                          value={form.watch('availability.timezone') || 'UTC'}
                          onValueChange={(value) => {
                            const availability = form.getValues('availability') || {};
                            form.setValue('availability', {
                              ...availability,
                              timezone: value
                            });
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select a timezone" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectLabel>Common Timezones</SelectLabel>
                              <SelectItem value="UTC">UTC</SelectItem>
                              <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                              <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                              <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                              <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                              <SelectItem value="Europe/London">London (GMT)</SelectItem>
                              <SelectItem value="Europe/Paris">Paris (CET)</SelectItem>
                              <SelectItem value="Asia/Tokyo">Tokyo (JST)</SelectItem>
                              <SelectItem value="Asia/Shanghai">Shanghai (CST)</SelectItem>
                              <SelectItem value="Australia/Sydney">Sydney (AEST)</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    <div className="flex justify-end space-x-2">
                      <Button 
                        variant="outline" 
                        type="button" 
                        onClick={() => setIsEditing(false)}
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={updateCoachMutation.isPending}
                      >
                        {updateCoachMutation.isPending && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Save Changes
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid gap-6 md:grid-cols-3">
                <Card>
                  <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                    <MapPin className="mr-2 h-4 w-4" />
                    <CardTitle className="text-sm font-medium">Location</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-medium">
                      {coach.location}
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                    <Clock className="mr-2 h-4 w-4" />
                    <CardTitle className="text-sm font-medium">Availability</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-medium">
                      {coach.availability?.generalAvailability || "Contact for availability"}
                    </div>
                    {coach.availability?.timezone && (
                      <div className="text-sm text-muted-foreground mt-1">
                        Timezone: {coach.availability.timezone}
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                    <Briefcase className="mr-2 h-4 w-4" />
                    <CardTitle className="text-sm font-medium">Languages</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-medium">
                      {coach.languages?.join(", ") || "English"}
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {user?.isAdmin && (
                <Card>
                  <CardHeader>
                    <CardTitle>Admin Information</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <p className="font-medium text-sm">Email Address:</p>
                        <p>{coach.email}</p>
                      </div>
                      <div>
                        <p className="font-medium text-sm">User ID:</p>
                        <p>{coach.userId}</p>
                      </div>
                      <div>
                        <p className="font-medium text-sm">Status:</p>
                        <Badge variant={coach.isActive ? "default" : "destructive"}>
                          {coach.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div>
                        <p className="font-medium text-sm">Account Created:</p>
                        <p>{coach.createdAt ? new Date(coach.createdAt).toLocaleDateString() : "N/A"}</p>
                      </div>
                      {coach.availability?.timezone && (
                        <div>
                          <p className="font-medium text-sm">Timezone:</p>
                          <p>{coach.availability.timezone}</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>About</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose dark:prose-invert">
                    <p>{coach.bio}</p>
                  </div>
                </CardContent>
              </Card>

              {coachTopics && Array.isArray(coachTopics) && coachTopics.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Areas of Expertise</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {coachTopics.map((topic: any) => (
                        <Badge key={topic.id} variant="secondary">
                          {topic.name}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {coach.expertiseAreas && coach.expertiseAreas.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Additional Expertise</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {coach.expertiseAreas.map((area: string, index: number) => (
                        <Badge key={index} variant="outline">
                          {area}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
