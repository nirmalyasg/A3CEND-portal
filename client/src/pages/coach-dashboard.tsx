import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CalendarIcon, UserIcon, ClipboardListIcon, UsersIcon } from 'lucide-react';

export default function CoachDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("profile");
  
  // Determine if user is authenticated based on user object
  const isAuthenticated = !!user;

  // Fetch the coach profile
  const {
    data: coachProfile,
    isLoading: profileLoading,
    error: profileError
  } = useQuery({
    queryKey: ['/api/coach/profile'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });

  // Fetch the coach's sessions
  const {
    data: coachSessions,
    isLoading: sessionsLoading,
    error: sessionsError
  } = useQuery({
    queryKey: ['/api/coach/sessions'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });

  // Show loading state
  if (isLoading || profileLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-lg">Loading coach dashboard...</p>
        </div>
      </div>
    );
  }

  // Redirect if not authenticated or not a coach
  if (!isLoading && !user) {
    return <Navigate to="/auth" />;
  }

  // Check if user is a coach
  if (!isLoading && user && user?.userType !== 'coach' && !user?.isAdmin) {
    toast({
      title: "Access Denied",
      description: "You don't have permission to access the coach dashboard.",
      variant: "destructive"
    });
    return <Navigate to="/" />;
  }

  // Format dates for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Handle profile error
  if (profileError) {
    toast({
      title: "Error",
      description: "Failed to load coach profile. Please try again later.",
      variant: "destructive"
    });
  }

  // Handle sessions error
  if (sessionsError) {
    toast({
      title: "Error",
      description: "Failed to load coaching sessions. Please try again later.",
      variant: "destructive"
    });
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold mb-8">Coach Dashboard</h1>
      
      <Tabs 
        value={activeTab} 
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <TabsList className="grid grid-cols-3 gap-4 mb-8">
          <TabsTrigger value="profile" className="flex items-center gap-2">
            <UserIcon className="h-4 w-4" />
            <span>Profile</span>
          </TabsTrigger>
          <TabsTrigger value="sessions" className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4" />
            <span>Sessions</span>
          </TabsTrigger>
          <TabsTrigger value="clients" className="flex items-center gap-2">
            <UsersIcon className="h-4 w-4" />
            <span>Clients</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="profile" className="space-y-6">
          {profileLoading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-12 bg-gray-200 rounded"></div>
              <div className="h-24 bg-gray-200 rounded"></div>
              <div className="h-12 bg-gray-200 rounded"></div>
            </div>
          ) : coachProfile?.success && coachProfile?.data ? (
            <Card>
              <CardHeader className="flex flex-row gap-4 items-start">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={coachProfile.data.profileImage || ''} alt={coachProfile.data.name} />
                  <AvatarFallback className="text-2xl">{coachProfile.data.name?.charAt(0) || user?.username?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-2xl">{coachProfile.data.name}</CardTitle>
                  <CardDescription className="text-lg">{coachProfile.data.email}</CardDescription>
                  <div className="text-sm text-muted-foreground mt-1">
                    {coachProfile.data.location}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-medium text-lg">Bio</h3>
                  <p className="mt-1">{coachProfile.data.bio}</p>
                </div>
                
                {coachProfile.data.expertiseAreas && coachProfile.data.expertiseAreas.length > 0 && (
                  <div>
                    <h3 className="font-medium text-lg">Areas of Expertise</h3>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {coachProfile.data.expertiseAreas.map((area: string, index: number) => (
                        <span key={index} className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-sm">
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {coachProfile.data.languages && coachProfile.data.languages.length > 0 && (
                  <div>
                    <h3 className="font-medium text-lg">Languages</h3>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {coachProfile.data.languages.map((language: string, index: number) => (
                        <span key={index} className="px-3 py-1 bg-secondary/50 text-secondary-foreground rounded-full text-sm">
                          {language}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="flex justify-end">
                <Button variant="outline">Edit Profile</Button>
              </CardFooter>
            </Card>
          ) : (
            <div className="text-center py-8">
              <p className="text-xl">Failed to load coach profile</p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="sessions" className="space-y-6">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Sessions</CardTitle>
                <CardDescription>
                  Your scheduled coaching sessions
                </CardDescription>
              </CardHeader>
              <CardContent>
                {sessionsLoading ? (
                  <div className="animate-pulse space-y-4">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="h-16 bg-gray-200 rounded"></div>
                    ))}
                  </div>
                ) : coachSessions?.success && coachSessions?.data?.length > 0 ? (
                  <div className="space-y-4">
                    {coachSessions.data
                      .filter((session: any) => new Date(session.scheduledAt) >= new Date())
                      .sort((a: any, b: any) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
                      .map((session: any) => (
                        <Card key={session.id}>
                          <CardHeader className="p-4">
                            <div className="flex justify-between">
                              <CardTitle className="text-lg">{session.topic}</CardTitle>
                              <span className="text-sm text-muted-foreground">{formatDate(session.scheduledAt)}</span>
                            </div>
                            <CardDescription>
                              {session.description}
                            </CardDescription>
                          </CardHeader>
                          <CardFooter className="p-4 pt-0 flex justify-end gap-2">
                            <Button variant="outline" size="sm">View Details</Button>
                            <Button size="sm">Join Session</Button>
                          </CardFooter>
                        </Card>
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No upcoming sessions scheduled</p>
                    <Button variant="outline" className="mt-4">Schedule New Session</Button>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Past Sessions</CardTitle>
                <CardDescription>
                  Review your completed coaching sessions
                </CardDescription>
              </CardHeader>
              <CardContent>
                {sessionsLoading ? (
                  <div className="animate-pulse space-y-4">
                    {[1, 2].map(i => (
                      <div key={i} className="h-16 bg-gray-200 rounded"></div>
                    ))}
                  </div>
                ) : coachSessions?.success && coachSessions?.data?.length > 0 ? (
                  <div className="space-y-4">
                    {coachSessions.data
                      .filter((session: any) => new Date(session.scheduledAt) < new Date())
                      .sort((a: any, b: any) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
                      .slice(0, 5) // Show only 5 most recent
                      .map((session: any) => (
                        <Card key={session.id}>
                          <CardHeader className="p-4">
                            <div className="flex justify-between">
                              <CardTitle className="text-lg">{session.topic}</CardTitle>
                              <span className="text-sm text-muted-foreground">{formatDate(session.scheduledAt)}</span>
                            </div>
                          </CardHeader>
                          <CardFooter className="p-4 pt-0 flex justify-end gap-2">
                            <Button variant="outline" size="sm">View Notes</Button>
                            <Button variant="secondary" size="sm">Session Report</Button>
                          </CardFooter>
                        </Card>
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No past sessions found</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="clients" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Your Clients</CardTitle>
              <CardDescription>
                Manage your coaching relationships
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <p className="text-gray-500">Client management coming soon</p>
                <Button variant="outline" className="mt-4">Request Feature</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}