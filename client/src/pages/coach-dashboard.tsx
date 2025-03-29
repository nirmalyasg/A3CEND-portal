import React, { useEffect, useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, UserIcon, ClipboardListIcon, UsersIcon, Edit, X, Plus, Upload, Save, Clock, Trash2 } from 'lucide-react';

// Define types for the API responses
interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface CoachProfile {
  id: number;
  name: string;
  email: string;
  bio: string;
  briefProfile: string | null;
  linkedinProfile: string | null;
  expertiseAreas: string[] | null;
  languages: string[] | null;
  location: string;
  profileImage: string | null;
  certifications: any | null;
  specializations: any | null;
  education: any | null;
  contentResources: any | null;
  testimonials: any | null;
  currency: string;
  availability: {
    availabilitySlots: Array<{
      date: string;
      startTime: string;
      endTime: string;
      status: string;
    }>;
    recurringAvailability: Array<{
      day: string;
      slots: Array<{
        startTime: string;
        endTime: string;
      }>;
      repeatWeekly: boolean;
    }>;
    timezone: string;
    generalAvailability: string;
  };
  isActive: boolean;
  userId: number;
  createdAt: Date | null;
}

interface CoachSession {
  id: number;
  coachId: number;
  userId: number;
  topic: string;
  description: string;
  scheduledAt: string;
  duration: number;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function CoachDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("profile");
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState<Partial<CoachProfile>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const queryClient = useQueryClient();
  
  // Determine if user is authenticated based on user object
  const isAuthenticated = !!user;

  // Fetch the coach profile with type
  const {
    data: coachProfileResponse,
    isLoading: profileLoading,
    error: profileError
  } = useQuery<ApiResponse<CoachProfile>>({
    queryKey: ['/api/coach/profile'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });

  // Fetch the coach's sessions with type
  const {
    data: coachSessionsResponse,
    isLoading: sessionsLoading,
    error: sessionsError
  } = useQuery<ApiResponse<CoachSession[]>>({
    queryKey: ['/api/coach/sessions'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });
  
  // Extract the data from the responses
  const coachProfile = coachProfileResponse?.success ? coachProfileResponse : null;
  const coachSessions = coachSessionsResponse?.success ? coachSessionsResponse : null;
  
  // Initialize form data when coach profile is loaded
  useEffect(() => {
    if (coachProfileResponse?.success && coachProfileResponse?.data) {
      setFormData(coachProfileResponse.data);
    }
  }, [coachProfileResponse]);

  // Move this hook to the top level
  const [, setLocation] = useLocation();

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
    setLocation("/auth");
    return null;
  }

  // Check if user is a coach
  if (!isLoading && user && user?.userType !== 'coach' && !user?.isAdmin) {
    toast({
      title: "Access Denied",
      description: "You don't have permission to access the coach dashboard.",
      variant: "destructive"
    });
    setLocation("/");
    return null;
  }

  // Format dates for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  // Handle entering edit mode and cancel
  const handleEditClick = () => {
    setEditMode(true);
  };
  
  const handleCancelEdit = () => {
    setEditMode(false);
    // Reset form data to original profile data
    if (coachProfileResponse?.success && coachProfileResponse?.data) {
      setFormData(coachProfileResponse.data);
    }
  };
  
  // Handle form field changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Handle select field changes
  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Handle comma-separated inputs like expertise areas and languages
  const handleArrayInputChange = (name: string, value: string) => {
    const items = value.split(',').map(item => item.trim()).filter(Boolean);
    setFormData((prev) => ({
      ...prev,
      [name]: items
    }));
  };
  
  // Submit form data
  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    try {
      const response = await fetch('/api/coach/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });
      
      const result = await response.json();
      
      if (result.success) {
        toast({
          title: "Success",
          description: "Your profile has been updated.",
        });
        setEditMode(false);
        // Refetch coach profile
        queryClient.invalidateQueries({ queryKey: ['/api/coach/profile'] });
      } else {
        toast({
          title: "Error",
          description: result.message || "Failed to update profile.",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again later.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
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
          ) : coachProfileResponse?.success && coachProfileResponse?.data ? (
            <Card>
              <CardHeader className="flex flex-row gap-4 items-start">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={coachProfileResponse.data.profileImage || ''} alt={coachProfileResponse.data.name} />
                  <AvatarFallback className="text-2xl">{coachProfileResponse.data.name?.charAt(0) || user?.username?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  {editMode ? (
                    <div className="space-y-2">
                      <div>
                        <Label htmlFor="name">Name</Label>
                        <Input 
                          id="name" 
                          name="name" 
                          value={formData.name || ''} 
                          onChange={handleInputChange}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor="location">Location</Label>
                        <Input 
                          id="location" 
                          name="location" 
                          value={formData.location || ''} 
                          onChange={handleInputChange}
                          className="mt-1"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <CardTitle className="text-2xl">{coachProfileResponse.data.name}</CardTitle>
                      <CardDescription className="text-lg">{coachProfileResponse.data.email}</CardDescription>
                      <div className="text-sm text-muted-foreground mt-1">
                        {coachProfileResponse.data.location}
                      </div>
                    </>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {editMode ? (
                  <div className="space-y-6">
                    <div>
                      <Label htmlFor="bio">Bio</Label>
                      <Textarea 
                        id="bio" 
                        name="bio" 
                        value={formData.bio || ''} 
                        onChange={handleInputChange}
                        rows={5}
                        className="mt-1"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="briefProfile">Brief Profile</Label>
                      <Textarea 
                        id="briefProfile" 
                        name="briefProfile" 
                        value={formData.briefProfile || ''} 
                        onChange={handleInputChange}
                        rows={3}
                        className="mt-1"
                        placeholder="A short summary of your experience and approach"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="linkedinProfile">LinkedIn Profile URL</Label>
                      <Input 
                        id="linkedinProfile" 
                        name="linkedinProfile" 
                        value={formData.linkedinProfile || ''} 
                        onChange={handleInputChange}
                        className="mt-1"
                        placeholder="https://linkedin.com/in/yourprofile"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="expertiseAreas">Areas of Expertise (comma-separated)</Label>
                      <Input 
                        id="expertiseAreas" 
                        name="expertiseAreas" 
                        value={formData.expertiseAreas ? formData.expertiseAreas.join(', ') : ''} 
                        onChange={(e) => handleArrayInputChange('expertiseAreas', e.target.value)}
                        className="mt-1"
                        placeholder="Leadership, Executive Coaching, Career Development"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="languages">Languages (comma-separated)</Label>
                      <Input 
                        id="languages" 
                        name="languages" 
                        value={formData.languages ? formData.languages.join(', ') : ''} 
                        onChange={(e) => handleArrayInputChange('languages', e.target.value)}
                        className="mt-1"
                        placeholder="English, Spanish, French"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="currency">Currency</Label>
                      <Select
                        value={formData.currency || 'USD'}
                        onValueChange={(value) => handleSelectChange('currency', value)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="EUR">EUR (€)</SelectItem>
                          <SelectItem value="GBP">GBP (£)</SelectItem>
                          <SelectItem value="INR">INR (₹)</SelectItem>
                          <SelectItem value="JPY">JPY (¥)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <h3 className="font-medium text-lg">Bio</h3>
                      <p className="mt-1">{coachProfileResponse.data.bio}</p>
                    </div>
                    
                    {coachProfileResponse.data.expertiseAreas && coachProfileResponse.data.expertiseAreas.length > 0 && (
                      <div>
                        <h3 className="font-medium text-lg">Areas of Expertise</h3>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {coachProfileResponse.data.expertiseAreas.map((area: string, index: number) => (
                            <span key={index} className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-sm">
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {coachProfileResponse.data.languages && coachProfileResponse.data.languages.length > 0 && (
                      <div>
                        <h3 className="font-medium text-lg">Languages</h3>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {coachProfileResponse.data.languages.map((language: string, index: number) => (
                            <span key={index} className="px-3 py-1 bg-secondary/50 text-secondary-foreground rounded-full text-sm">
                              {language}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {coachProfileResponse.data.linkedinProfile && (
                      <div>
                        <h3 className="font-medium text-lg">LinkedIn Profile</h3>
                        <a 
                          href={coachProfileResponse.data.linkedinProfile} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          {coachProfileResponse.data.linkedinProfile}
                        </a>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
              <CardFooter className="flex justify-end gap-2">
                {editMode ? (
                  <>
                    <Button variant="outline" onClick={handleCancelEdit} disabled={isSubmitting}>
                      Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <span className="mr-2">Saving</span>
                          <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                        </>
                      ) : (
                        'Save Changes'
                      )}
                    </Button>
                  </>
                ) : (
                  <Button variant="outline" onClick={handleEditClick}>
                    Edit Profile
                  </Button>
                )}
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
                ) : coachSessionsResponse?.success && coachSessionsResponse?.data?.length > 0 ? (
                  <div className="space-y-4">
                    {coachSessionsResponse.data
                      .filter((session: CoachSession) => new Date(session.scheduledAt) >= new Date())
                      .sort((a: CoachSession, b: CoachSession) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
                      .map((session: CoachSession) => (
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
                ) : coachSessionsResponse?.success && coachSessionsResponse?.data?.length > 0 ? (
                  <div className="space-y-4">
                    {coachSessionsResponse.data
                      .filter((session: CoachSession) => new Date(session.scheduledAt) < new Date())
                      .sort((a: CoachSession, b: CoachSession) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
                      .slice(0, 5) // Show only 5 most recent
                      .map((session: CoachSession) => (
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