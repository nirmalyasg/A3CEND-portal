import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { LearningPath } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Plus, Users, Award, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface LearningPathResponse {
  learningPaths: LearningPath[];
  components?: {
    courses: any[];
    assessments: any[];
    webinars: any[];
    coachingTopics: any[];
  };
}

export default function LearningPathsPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  // Get learning paths based on user role
  const { data, isLoading, error } = useQuery<LearningPath[] | LearningPathResponse>({
    queryKey: [user?.isAdmin ? "/api/learning-paths" : `/api/learning-paths/assigned/${user?.id}`],
    enabled: !!user,
  });

  const learningPaths = user?.isAdmin 
    ? (data as LearningPath[] || [])
    : ((data as LearningPathResponse)?.learningPaths || []);

  const handleCardClick = (id: number) => {
    navigate(`/learning-paths/${id}`);
  };

  if (error) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-500">Error Loading Learning Paths</h1>
            <p className="text-muted-foreground mt-2">Please try again later</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Learning Paths</h1>
            <p className="text-muted-foreground">
              {user?.isAdmin 
                ? "Manage and create learning paths"
                : "Your assigned learning journeys for career growth"
              }
            </p>
          </div>
          {user?.isAdmin && (
            <Button onClick={() => navigate("/learning-paths/create")}>
              <Plus className="mr-2 h-4 w-4" />
              Create Path
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="animate-pulse">
                <div className="h-48 bg-muted rounded-lg"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {learningPaths.map((path) => (
              <Card 
                key={path.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => handleCardClick(path.id)}
              >
                <CardHeader>
                  <CardTitle className="flex justify-between items-start">
                    <span>{path.title}</span>
                    <Badge variant={path.status === 'published' ? 'default' : 'secondary'}>
                      {path.status}
                    </Badge>
                  </CardTitle>
                  <p className="text-muted-foreground">{path.description}</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center text-sm">
                      <Users className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span>{path.targetAudience || "Not specified"}</span>
                    </div>
                    {path.estimatedDuration && (
                      <div className="flex items-center text-sm">
                        <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                        <span>{path.estimatedDuration} hours</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}