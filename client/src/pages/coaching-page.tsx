import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { CoachingSession, Coach, Skill, CoachTopic } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, Calendar, Clock } from "lucide-react";
import { format } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
// removed wouter in favor of react-router-dom


interface LearningPathComponents {
  courses: any[];
  assessments: any[];
  webinars: any[];
  coachingTopics: CoachTopic[];
}

export default function CoachingPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [selectedSkill, setSelectedSkill] = useState<string>("all");
  const [selectedCoach, setSelectedCoach] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  // Use navigate from react-router-dom instead of setLocation from wouter

  // Query for all coaches (available for all users)
  const { data: allCoaches, isLoading: loadingAllCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
    enabled: !!user?.id, // Enable for all authenticated users
  });

  // For regular users, get only assigned coaching topics from their learning paths
  const { data: learningPathComponents, isLoading: loadingComponents } = useQuery<LearningPathComponents>({
    queryKey: [`/api/users/${user?.id}/learning-path-components`],
    enabled: !user?.isAdmin && !!user?.id,
  });

  // Fetch skills
  const { data: skills, isLoading: loadingSkills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
  });

  // Fetch coaching topics (available for all users)
  const { data: allCoachTopics, isLoading: loadingAllTopics } = useQuery<CoachTopic[]>({
    queryKey: ["/api/coaching-topics"],
    enabled: !!user?.id, // Enable for all authenticated users
  });

  // Fetch user's coaching sessions
  const { data: sessionsResponse, isLoading: loadingSessions } = useQuery<{ success: boolean, data: CoachingSession[] }>({
    queryKey: ["/api/coaching-sessions", user?.id],
  });
  
  // Extract the sessions from the API response
  const sessions = sessionsResponse?.success ? sessionsResponse.data : [];

  // Use all coaches for all user types to ensure everyone can see the coaches
  const coaches = allCoaches || [];

  const coachTopics = user?.isAdmin ? allCoachTopics : learningPathComponents?.coachingTopics || [];

  const form = useForm({
    defaultValues: {
      coachId: null as number | null,
      scheduledAt: new Date().toISOString().slice(0, 16),
      duration: 60,
      notes: "",
      topic: "",
      meetingType: "standard",
      status: "scheduled",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      try {
        console.log("Creating coaching session with data:", {
          ...data,
          userId: user?.id,
        });
        
        const response = await fetch("/api/coaching-sessions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...data,
            userId: user?.id,
          }),
        });
        
        const result = await response.json();
        console.log("Session creation response:", result);
        
        if (!response.ok) {
          throw new Error(result.message || "Failed to schedule session");
        }
        
        return result;
      } catch (error) {
        console.error("Session scheduling error:", error);
        throw error;
      }
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      setOpen(false);
      form.reset();
      
      // Check if calendar invite was created
      if (result.calendar && result.calendar.success) {
        toast({ 
          title: "Session scheduled successfully", 
          description: "Calendar invites have been sent to all participants."
        });
      } else if (result.calendar) {
        // Calendar processing attempted but had an issue
        toast({ 
          title: "Session scheduled successfully", 
          description: "Session created but calendar invites could not be sent: " + (result.calendar.message || "Unknown error")
        });
      } else {
        // No calendar processing attempted
        toast({ title: "Session scheduled successfully" });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to schedule session",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    createMutation.mutate({
      ...data,
      coachId: selectedCoach,
    });
  };

  const getCoachName = (coachId: number) => {
    const coach = coaches?.find((c) => c.id === coachId);
    return coach ? coach.name || `Coach ${coach.userId}` : "Unknown Coach";
  };

  const getCoachExpertise = (coachId: number) => {
    const topics = coachTopics?.filter((topic) => topic.coachId === coachId);
    return topics?.map((topic) => topic.expertise).join(", ") || "No expertise listed";
  };

  // Filter coaches based on selected skill
  const filteredCoaches = coaches?.filter((coach) => {
    if (selectedSkill === "all") return true;
    const coachSkills = coachTopics
      ?.filter((topic) => topic.coachId === coach.id)
      ?.map((topic) => topic.topicId.toString());
    return coachSkills?.includes(selectedSkill);
  });

  const isLoading = loadingAllCoaches || loadingSkills || loadingAllTopics || loadingSessions || loadingComponents;

  if (isLoading) {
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
            <h1 className="text-2xl font-bold">Coaching</h1>
            <p className="text-muted-foreground">
              Browse available coaches and schedule coaching sessions
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => navigate('/coaching/sessions')}
              className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2"
              size="lg"
            >
              <Calendar className="h-5 w-5" />
              View & Manage Your Sessions
            </Button>
          </div>
        </div>

        <Tabs defaultValue="coaches" className="space-y-4">
          <TabsList>
            <TabsTrigger value="coaches">Available Coaches</TabsTrigger>
            <TabsTrigger value="sessions">My Sessions</TabsTrigger>
          </TabsList>

          <TabsContent value="coaches" className="space-y-4">
            <div className="flex gap-4 mb-4">
              <Select
                value={selectedSkill}
                onValueChange={setSelectedSkill}
              >
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Filter by skill" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Skills</SelectItem>
                  {skills?.map((skill) => (
                    <SelectItem key={skill.id} value={skill.id.toString()}>
                      {skill.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {!filteredCoaches || filteredCoaches.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">
No coaches are currently available in the system
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredCoaches.map((coach) => (
                  <Card
                    key={coach.id}
                    className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/coaching/profile/${coach.id}`);
                    }}
                  >
                    <CardHeader className="flex flex-col items-center sm:items-start sm:flex-row sm:gap-4">
                      <Avatar className="h-16 w-16 mb-2 sm:mb-0">
                        <AvatarImage src={coach.profileImage || undefined} alt={coach.name} />
                        <AvatarFallback>{(coach.name || "Coach").split(' ').map(n => n[0]).join('')}</AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle>Coach {coach.name || coach.userId}</CardTitle>
                        <CardDescription>{coach.bio}</CardDescription>
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <div className="space-y-2">
                        <p className="text-sm">
                          <span className="font-medium">Expertise:</span> {getCoachExpertise(coach.id)}
                        </p>
                        <p className="text-sm">
                          <span className="font-medium">Languages:</span>{" "}
                          {coach.languages?.join(", ") || "Not specified"}
                        </p>
                      </div>
                    </CardContent>
                    <CardFooter>
                      <Dialog open={open && selectedCoach === coach.id} onOpenChange={(isOpen) => {
                        setOpen(isOpen);
                        if (isOpen) setSelectedCoach(coach.id);
                      }}>
                        <DialogTrigger asChild>
                          <Button
                            className="w-full"
                            onClick={(e) => {
                              e.stopPropagation(); 
                            }}
                          >
                            Schedule Session
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl" onClick={(e) => e.stopPropagation()}>
                          <DialogHeader>
                            <DialogTitle>Schedule Coaching Session</DialogTitle>
                          </DialogHeader>
                          <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" onClick={(e) => e.stopPropagation()}>
                              <FormField
                                control={form.control}
                                name="scheduledAt"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Date and Time</FormLabel>
                                    <FormControl>
                                      <Input
                                        type="datetime-local"
                                        {...field}
                                        value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ''}
                                        onChange={(e) => field.onChange(e.target.value)}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name="duration"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Duration (minutes)</FormLabel>
                                    <FormControl>
                                      <Input
                                        type="number"
                                        {...field}
                                        onChange={(e) => field.onChange(parseInt(e.target.value))}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name="topic"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Topic</FormLabel>
                                    <FormControl>
                                      <Input {...field} placeholder="Meeting topic" />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name="notes"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Session Notes</FormLabel>
                                    <FormControl>
                                      <Textarea {...field} placeholder="What would you like to discuss?" />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name="meetingType"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Meeting Type</FormLabel>
                                    <Select
                                      value={field.value}
                                      onValueChange={field.onChange}
                                    >
                                      <FormControl>
                                        <SelectTrigger>
                                          <SelectValue placeholder="Select meeting type" />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        <SelectItem value="standard">Standard (Email Only)</SelectItem>
                                        <SelectItem value="teams">Microsoft Teams</SelectItem>
                                        <SelectItem value="zoom">Zoom</SelectItem>
                                        <SelectItem value="meet">Google Meet</SelectItem>
                                        <SelectItem value="in-person">In Person</SelectItem>
                                      </SelectContent>
                                    </Select>
                                    <p className="text-sm text-muted-foreground mt-1">
                                      Calendar invites will be generated for online meetings
                                    </p>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <Button type="submit" disabled={createMutation.isPending}>
                                {createMutation.isPending && (
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                Schedule Session
                              </Button>
                            </form>
                          </Form>
                        </DialogContent>
                      </Dialog>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="sessions">
            <div className="mb-4 flex justify-end">
              <Button
                onClick={() => navigate('/coaching/sessions')}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Calendar className="h-4 w-4" />
                View All Sessions
              </Button>
            </div>
            
            {!sessions || sessions.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">You haven't scheduled any coaching sessions yet</p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {sessions.map((session) => (
                  <Card key={session.id} className="flex flex-col">
                    <CardHeader className="flex flex-col items-center sm:items-start sm:flex-row sm:gap-4">
                      <Avatar className="h-12 w-12 mb-2 sm:mb-0">
                        {(() => {
                          const coach = coaches?.find(c => c.id === session.coachId);
                          return (
                            <>
                              <AvatarImage src={coach?.profileImage || undefined} alt={getCoachName(session.coachId)} />
                              <AvatarFallback>
                                {getCoachName(session.coachId).split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </>
                          );
                        })()}
                      </Avatar>
                      <div>
                        <CardTitle>Session with {getCoachName(session.coachId)}</CardTitle>
                        <CardDescription>{session.notes}</CardDescription>
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <div className="space-y-4">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center text-sm">
                            <Calendar className="h-4 w-4 mr-2" />
                            {format(new Date(session.scheduledAt), "PPP p")}
                          </div>
                          <div className="flex items-center text-sm">
                            <Clock className="h-4 w-4 mr-2" />
                            {session.duration} minutes
                          </div>
                        </div>
                        <div className="text-sm">
                          Status: {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                        </div>
                        
                        {session.meetingUrl && (
                          <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-md">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-medium text-blue-800">Teams Meeting</p>
                                <p className="text-xs text-muted-foreground mt-1">Join this coaching session online</p>
                              </div>
                              <a 
                                href={session.meetingUrl} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="inline-flex h-8 items-center justify-center rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 focus-visible:outline-none"
                              >
                                Join Meeting
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                    <CardFooter>
                      {!session.meetingUrl && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="w-full"
                          onClick={async () => {
                            try {
                              const response = await fetch(`/api/calendar/coaching-session/${session.id}/calendar-invite`, {
                                method: "POST",
                                headers: {
                                  "Content-Type": "application/json"
                                }
                              });
                              
                              const result = await response.json();
                              
                              if (result.success) {
                                toast({
                                  title: "Calendar invite sent",
                                  description: "Teams meeting has been created and calendar invites have been sent",
                                });
                                queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions", user?.id] });
                              } else {
                                throw new Error(result.error || "Failed to create calendar invite");
                              }
                            } catch (error) {
                              console.error("Calendar invite error:", error);
                              toast({
                                title: "Failed to send calendar invite",
                                description: error instanceof Error ? error.message : "Unknown error occurred",
                                variant: "destructive",
                              });
                            }
                          }}
                        >
                          Generate Teams Meeting
                        </Button>
                      )}
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}