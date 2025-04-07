import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Coach, Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar } from "lucide-react";
import { useCoachCheck } from "@/components/coaching/coach-check";
import MyCoach from "@/components/coaching/my-coach";

export default function CoachingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedSkill, setSelectedSkill] = useState<string>("all");
  
  // Use the coach check hook to determine if user has assigned coaches
  const { hasAssignedCoach, isLoading: checkingCoach } = useCoachCheck();
  
  // Query for all coaches (only enabled if user doesn't have an assigned coach)
  const { data: allCoaches, isLoading: loadingAllCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
    enabled: !!user?.id && !hasAssignedCoach, // Only fetch all coaches if user doesn't have an assigned coach
  });
  
  // Fetch skills for filtering
  const { data: skills, isLoading: loadingSkills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
    enabled: !!user?.id && !hasAssignedCoach, // Only fetch skills if user doesn't have an assigned coach
  });
  
  // Filter coaches based on selected skill
  const filteredCoaches = allCoaches?.filter((coach) => {
    if (selectedSkill === "all") return true;
    // Simple filter by ID since we don't have coach skills data here
    return coach.expertiseAreas?.includes(selectedSkill);
  });
  
  const isLoading = checkingCoach || loadingAllCoaches || loadingSkills;
  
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
              {hasAssignedCoach 
                ? "View your assigned coach and schedule coaching sessions" 
                : "Browse available coaches and schedule coaching sessions"}
            </p>
          </div>
        </div>
        
        <Tabs defaultValue="coaches" className="space-y-4">
          <TabsList>
            <TabsTrigger value="coaches">
              {hasAssignedCoach ? "My Coach" : "Available Coaches"}
            </TabsTrigger>
            <TabsTrigger value="sessions">My Sessions</TabsTrigger>
          </TabsList>
          
          <TabsContent value="coaches" className="space-y-4">
            {/* Show skill filter only when displaying all coaches */}
            {!hasAssignedCoach && (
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
                      <SelectItem key={skill.id} value={skill.name}>
                        {skill.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            {/* Show either assigned coach or all coaches */}
            {hasAssignedCoach ? (
              <MyCoach userId={user?.id || 0} />
            ) : (
              <>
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
                        className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-blue-50"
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
                              <span className="font-medium">Languages:</span>{" "}
                              {coach.languages?.join(", ") || "Not specified"}
                            </p>
                          </div>
                        </CardContent>
                        <CardFooter>
                          <Button
                            className="w-full"
                            onClick={(e) => {
                              e.stopPropagation(); 
                              navigate(`/coaching/schedule/${coach.id}`);
                            }}
                          >
                            <Calendar className="mr-2 h-4 w-4" />
                            Schedule Session
                          </Button>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </TabsContent>
          
          <TabsContent value="sessions">
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                You don't have any scheduled sessions yet.
              </p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={() => navigate("/coaching/sessions")}
              >
                View All Sessions
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}