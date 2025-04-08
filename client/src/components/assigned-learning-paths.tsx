import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { 
  BookOpen, Loader2, GraduationCap, Award, ArrowRight,
  CheckCircle2, FileWarning, Lightbulb
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useLocation } from "wouter";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface LearningPath {
  id: number;
  title: string;
  description: string;
  duration: number;
  category: string;
  difficulty: string;
  progress?: number;
  components?: {
    sequence: Array<{
      type: string;
      componentId: number;
      componentTitle: string;
      estimatedDuration: number;
      requiredForCompletion: boolean;
    }>
  }
}

interface Components {
  courses: any[];
  assessments: any[];
  webinars: any[];
  coachingTopics: any[];
}

interface AssignedLearningPathsProps {
  hasUploadedAssessment: boolean;
  hasExtractedInsights: boolean;
  onCreateGoalFromPath?: (pathId: number, pathTitle: string) => void;
  showEmptyState?: boolean;
}

export function AssignedLearningPaths({ 
  hasUploadedAssessment = false, 
  hasExtractedInsights = false,
  onCreateGoalFromPath,
  showEmptyState = true
}: AssignedLearningPathsProps) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  
  // Fetch assigned learning paths
  const { data: learningPathsResponse, isLoading: isLoadingPaths } = useQuery<{ success: boolean; data: LearningPath[] }>({
    queryKey: ["/api/learning-paths/assigned", user?.id],
    enabled: !!user?.id
  });
  
  // Extract learning paths from response
  const learningPaths = learningPathsResponse?.success ? learningPathsResponse.data : [];
  
  // Fetch components in these learning paths
  const { data: pathComponents, isLoading: isLoadingComponents } = useQuery<Components>({
    queryKey: ["/api/learning-paths/components", user?.id],
    enabled: !!user?.id && learningPaths && learningPaths.length > 0,
  });
  
  // Show loading state if data is being fetched
  if (isLoadingPaths) {
    return (
      <div className="flex justify-center py-6">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  
  // Early return for assessment process guidance
  if (!hasUploadedAssessment) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileWarning className="h-5 w-5" />
            Assessment Required
          </CardTitle>
          <CardDescription>
            Complete your assessment to view your personalized learning paths
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 text-center text-muted-foreground">
          <FileWarning className="mx-auto h-8 w-8 mb-3 opacity-70" />
          <p>You need to complete a competency assessment before viewing your learning paths.</p>
          <p className="mt-2 text-sm">
            Upload your assessment report in the Documents section (Step 1) to proceed.
          </p>
        </CardContent>
      </Card>
    );
  }
  
  if (!hasExtractedInsights && hasUploadedAssessment) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5" />
            Generate Insights
          </CardTitle>
          <CardDescription>
            Extract insights from your assessment to see your learning paths
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-0">
          <Alert>
            <Lightbulb className="h-4 w-4" />
            <AlertTitle>Extract Assessment Insights</AlertTitle>
            <AlertDescription>
              Click the "Extract Insights" button on your uploaded assessment document 
              to analyze your competencies and view your personalized learning paths.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }
  
  // Handle no assigned paths
  if ((!learningPaths || learningPaths.length === 0) && showEmptyState) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Assigned Learning Paths
          </CardTitle>
          <CardDescription>
            You don't have any learning paths assigned yet
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 text-center text-muted-foreground">
          <BookOpen className="mx-auto h-8 w-8 mb-2 opacity-70" />
          <p>No learning paths have been assigned to you.</p>
          <p className="mt-1 text-sm">
            Learning paths will be assigned based on your assessment results and development needs.
          </p>
        </CardContent>
      </Card>
    );
  }
  
  // Count total components in path
  const getComponentCount = (path: LearningPath) => {
    if (!path.components?.sequence) return 0;
    return path.components.sequence.length;
  }
  
  // Check if a path has a certain component type
  const hasComponentType = (path: LearningPath, type: string) => {
    return path.components?.sequence.some(c => c.type === type) || false;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Assigned Learning Paths</h3>
      </div>
      
      <div className="space-y-3">
        {learningPaths?.map(path => (
          <Card key={path.id} className="overflow-hidden border border-muted">
            <CardHeader className="p-4 pb-0">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-md">{path.title}</CardTitle>
                  <CardDescription className="line-clamp-1">
                    {path.description}
                  </CardDescription>
                </div>
                <div className="flex flex-col gap-1 items-end">
                  {path.category && (
                    <Badge variant="outline" className="font-normal">
                      {path.category}
                    </Badge>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {path.duration || 0} hours · {path.difficulty || 'intermediate'}
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-2">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <div className="flex gap-1">
                    <span className="text-muted-foreground">Components:</span>
                    <span>{getComponentCount(path)}</span>
                  </div>
                  <div>
                    <span>{path.progress || 0}% complete</span>
                  </div>
                </div>
                <Progress value={path.progress || 0} className="h-1" />
                
                <div className="pt-2 flex gap-1">
                  {hasComponentType(path, 'course') && (
                    <Badge variant="secondary" className="text-xs">
                      <BookOpen className="h-3 w-3 mr-1" /> Courses
                    </Badge>
                  )}
                  {hasComponentType(path, 'assessment') && (
                    <Badge variant="secondary" className="text-xs">
                      <CheckCircle2 className="h-3 w-3 mr-1" /> Assessments
                    </Badge>
                  )}
                  {hasComponentType(path, 'webinar') && (
                    <Badge variant="secondary" className="text-xs">
                      <GraduationCap className="h-3 w-3 mr-1" /> Webinars
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
            <CardFooter className="px-4 py-3 bg-secondary/20 flex justify-between items-center">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => onCreateGoalFromPath?.(path.id, path.title)}
                className="text-xs"
              >
                Create Goal <Lightbulb className="ml-1 h-3 w-3" />
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => navigate(`/learning-paths/${path.id}`)}
                className="text-xs"
              >
                View Path <ArrowRight className="ml-1 h-3 w-3" />
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}