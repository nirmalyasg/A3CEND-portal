import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, User, MapPin, Star, Award, BookOpen, Target } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "@/hooks/use-toast";

interface CoachProfile {
  coachId: number;
  coachName: string;
  specializations?: any;
  expertiseAreas?: string[];
  bio: string;
  briefProfile?: string;
  linkedinProfile?: string;
  profileImage?: string;
  sessionTopic: string;
}

interface LearningPathComponent {
  type: string;
  componentId: number;
  componentTitle: string;
  description: string;
  estimatedDuration: number;
  difficulty: string;
  skills?: string[];
  reasoning: string;
  coachProfile?: CoachProfile;
  requiredForCompletion: boolean;
}

const LearningPathComponentDetails: React.FC = () => {
  const params = useParams<{ pathId: string; componentIndex: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: learningPathsData, isLoading } = useQuery({
    queryKey: ["/api/personalized-learning-paths"],
  });

  const componentIndex = parseInt(params?.componentIndex || "0");
  const pathId = parseInt(params?.pathId || "0");
  
  // Find the specific learning path by ID
  const learningPath = learningPathsData?.data?.find((path: any) => path.id === pathId);
  const component: LearningPathComponent | null = 
    learningPath?.pathData?.sequence?.[componentIndex] || null;

  const bookSessionMutation = useMutation({
    mutationFn: async (sessionData: { coachId: number; topic: string; duration: number }) => {
      const response = await fetch("/api/coaching-sessions/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sessionData),
      });
      if (!response.ok) throw new Error("Failed to book session");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Session Booked Successfully",
        description: "Your coaching session has been scheduled. Check your email for details.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions/user"] });
    },
    onError: () => {
      toast({
        title: "Booking Failed",
        description: "Unable to book the session. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleBookSession = () => {
    if (component?.coachProfile) {
      // Navigate to coaching schedule page with coach information
      navigate(`/coaching/schedule/${component.coachProfile.coachId}?topic=${encodeURIComponent(component.coachProfile.sessionTopic)}&duration=${component.estimatedDuration}&context=learning-path`);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid gap-6">
            <div className="h-64 bg-gray-200 rounded"></div>
            <div className="h-48 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!component) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold mb-2">Component Not Found</h2>
              <p className="text-muted-foreground">
                The requested learning path component could not be found.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "beginner": return "bg-green-100 text-green-800";
      case "intermediate": return "bg-yellow-100 text-yellow-800";
      case "advanced": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "coaching_session": return <User className="w-4 h-4" />;
      case "course": return <BookOpen className="w-4 h-4" />;
      case "practice": return <Target className="w-4 h-4" />;
      default: return <BookOpen className="w-4 h-4" />;
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-6">
        <Button 
          variant="outline" 
          onClick={() => window.history.back()}
          className="mb-4"
        >
          ← Back to Learning Path
        </Button>
        
        <div className="flex items-center gap-2 mb-2">
          {getTypeIcon(component.type)}
          <Badge variant="outline" className={getDifficultyColor(component.difficulty)}>
            {component.difficulty}
          </Badge>
          {component.requiredForCompletion && (
            <Badge variant="default">Required</Badge>
          )}
        </div>
        
        <h1 className="text-3xl font-bold mb-2">{component.componentTitle}</h1>
        <p className="text-muted-foreground text-lg">{component.description}</p>
      </div>

      <div className="grid gap-6">
        {/* Component Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Component Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-3 bg-muted/50 rounded">
                <Clock className="w-6 h-6 mx-auto mb-2 text-primary" />
                <div className="font-medium">{component.estimatedDuration} minutes</div>
                <div className="text-sm text-muted-foreground">Duration</div>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded">
                <Award className="w-6 h-6 mx-auto mb-2 text-primary" />
                <div className="font-medium capitalize">{component.difficulty}</div>
                <div className="text-sm text-muted-foreground">Difficulty</div>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded">
                <Target className="w-6 h-6 mx-auto mb-2 text-primary" />
                <div className="font-medium">{component.skills?.length || 0} Skills</div>
                <div className="text-sm text-muted-foreground">Focus Areas</div>
              </div>
            </div>

            {component.skills && component.skills.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Skills You'll Develop:</h4>
                <div className="flex flex-wrap gap-2">
                  {component.skills.map((skill, index) => (
                    <Badge key={index} variant="secondary" className="capitalize">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="border-l-4 border-primary pl-4">
              <h4 className="font-medium mb-1">Why This Component?</h4>
              <p className="text-sm text-muted-foreground">{component.reasoning}</p>
            </div>
          </CardContent>
        </Card>

        {/* Coach Profile (if applicable) */}
        {component.type === "coaching_session" && component.coachProfile && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Your Coach
              </CardTitle>
              <CardDescription>
                Meet your coaching expert for {component.coachProfile.sessionTopic}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-start gap-4">
                <Avatar className="w-16 h-16">
                  <AvatarImage 
                    src={component.coachProfile.profileImage} 
                    alt={component.coachProfile.coachName} 
                  />
                  <AvatarFallback className="text-lg">
                    {component.coachProfile.coachName.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <h3 className="text-xl font-semibold mb-1">
                    {component.coachProfile.coachName}
                  </h3>
                  
                  {component.coachProfile.briefProfile && (
                    <p className="text-muted-foreground mb-3">
                      {component.coachProfile.briefProfile}
                    </p>
                  )}

                  {component.coachProfile.expertiseAreas && component.coachProfile.expertiseAreas.length > 0 && (
                    <div className="mb-3">
                      <h4 className="font-medium mb-2">Expertise Areas:</h4>
                      <div className="flex flex-wrap gap-2">
                        {component.coachProfile.expertiseAreas.map((area, index) => (
                          <Badge key={index} variant="outline" className="capitalize">
                            {area}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {component.coachProfile.linkedinProfile && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => window.open(component.coachProfile?.linkedinProfile, '_blank')}
                    >
                      View LinkedIn Profile
                    </Button>
                  )}
                </div>
              </div>

              {component.coachProfile.bio && (
                <div>
                  <h4 className="font-medium mb-2">About Your Coach:</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {component.coachProfile.bio}
                  </p>
                </div>
              )}

              <div className="bg-muted/50 p-4 rounded">
                <h4 className="font-medium mb-2">Session Focus: {component.coachProfile.sessionTopic}</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  This coaching session will specifically address your {component.coachProfile.sessionTopic} 
                  development needs, providing personalized guidance and actionable strategies.
                </p>
                
                <Button 
                  onClick={handleBookSession}
                  disabled={bookSessionMutation.isPending}
                  className="w-full sm:w-auto"
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  {bookSessionMutation.isPending ? "Booking..." : "Book This Session"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-3">
              {component.type === "course" && (
                <Button size="lg" className="flex-1">
                  <BookOpen className="w-4 h-4 mr-2" />
                  Start Course
                </Button>
              )}
              {component.type === "practice" && (
                <Button 
                  size="lg" 
                  className="flex-1"
                  onClick={() => window.location.href = `/avatar/practice/avatar-select?scenarioId=${component.componentId}`}
                >
                  <Target className="w-4 h-4 mr-2" />
                  Start Practice Session
                </Button>
              )}
              <Button variant="outline" size="lg" className="flex-1">
                Add to My Schedule
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LearningPathComponentDetails;