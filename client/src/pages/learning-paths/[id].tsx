import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LearningPath } from "@shared/schema";
import { ArrowLeft, BookOpen, Users, Award, Clock, Video, GraduationCap, Users2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { AssignLearningPathDialog } from "@/components/dialogs/assign-learning-path-dialog";

export default function LearningPathDetails() {
  const { user } = useAuth();
  const params = useParams();
  const [, navigate] = useLocation();
  const pathId = params?.id ? parseInt(params.id) : null;

  const { data: path, isLoading } = useQuery<LearningPath>({
    queryKey: [`/api/learning-paths/${pathId}`],
    enabled: !!pathId && !isNaN(pathId),
  });

  // Fetch component details with proper typing
  const { data: courses } = useQuery<Array<{ id: number; title: string; description: string }>>({
    queryKey: ['/api/courses'],
    enabled: !!path?.components?.sequence.some(c => c.type === 'course'),
  });

  const { data: webinars } = useQuery<Array<{ id: number; title: string; description: string }>>({
    queryKey: ['/api/webinars'],
    enabled: !!path?.components?.sequence.some(c => c.type === 'webinar'),
  });

  const { data: assessments } = useQuery<Array<{ id: number; title: string; description: string }>>({
    queryKey: ['/api/assessments'],
    enabled: !!path?.components?.sequence.some(c => c.type === 'assessment'),
  });

  const { data: coachCohorts } = useQuery<Array<{ id: number; name: string; description: string }>>({
    queryKey: ['/api/coach-cohorts'],
    enabled: !!path?.components?.sequence.some(c => c.type === 'coaching_cohort'),
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/4"></div>
            <div className="h-4 bg-muted rounded w-2/3"></div>
            <div className="grid grid-cols-3 gap-4 mt-8">
              <div className="h-32 bg-muted rounded"></div>
              <div className="h-32 bg-muted rounded"></div>
              <div className="h-32 bg-muted rounded"></div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!path) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold">Learning Path Not Found</h1>
            <p className="text-muted-foreground mt-2">The requested learning path could not be found.</p>
            <Button onClick={() => navigate("/learning-paths")} className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Learning Paths
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Helper function to find component details with proper type handling
  const getComponentDetails = (component: { type: string; id: number }) => {
    switch (component.type) {
      case 'course':
        return courses?.find(c => c.id === component.id);
      case 'webinar':
        return webinars?.find(w => w.id === component.id);
      case 'assessment':
        return assessments?.find(a => a.id === component.id);
      case 'coaching_cohort':
        const cohort = coachCohorts?.find(c => c.id === component.id);
        return cohort ? { ...cohort, title: cohort.name } : null;
      default:
        return null;
    }
  };

  const getComponentIcon = (type: string) => {
    switch (type) {
      case 'course':
        return <BookOpen className="h-5 w-5 text-primary" />;
      case 'webinar':
        return <Video className="h-5 w-5 text-primary" />;
      case 'assessment':
        return <GraduationCap className="h-5 w-5 text-primary" />;
      case 'coaching_cohort':
        return <Users2 className="h-5 w-5 text-primary" />;
      default:
        return <BookOpen className="h-5 w-5 text-primary" />;
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <div className="flex justify-between items-start mb-8">
          <div className="flex items-center">
            <Button variant="ghost" onClick={() => navigate("/learning-paths")} className="mr-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold">{path.title}</h1>
              <p className="text-muted-foreground">{path.description}</p>
            </div>
          </div>
          {user?.isAdmin && (
            <AssignLearningPathDialog pathId={path.id} />
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center space-x-4">
              <Users className="h-5 w-5 text-primary" />
              <CardTitle>Target Audience</CardTitle>
            </CardHeader>
            <CardContent>
              <p>{path.targetAudience || "Not specified"}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center space-x-4">
              <Clock className="h-5 w-5 text-primary" />
              <CardTitle>Duration</CardTitle>
            </CardHeader>
            <CardContent>
              <p>{path.estimatedDuration ? `${path.estimatedDuration} hours` : "Not specified"}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center space-x-4">
              <Award className="h-5 w-5 text-primary" />
              <CardTitle>Status</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="capitalize">{path.status || "Not specified"}</p>
            </CardContent>
          </Card>
        </div>

        {path.objectives && path.objectives.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Learning Objectives</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc list-inside space-y-2">
                {path.objectives.map((objective, index) => (
                  <li key={index}>{objective}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {path.components?.sequence && path.components.sequence.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Learning Path Components</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {path.components.sequence.map((component, index) => {
                  const details = getComponentDetails(component);
                  const title = details?.title || (details as any)?.name || 'Untitled Component';
                  return (
                    <div key={index} className="flex items-start space-x-4 p-4 border rounded-lg">
                      <div className="flex-shrink-0">
                        {getComponentIcon(component.type)}
                      </div>
                      <div className="flex-grow">
                        <div className="font-medium">
                          {title}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {details?.description && (
                            <p className="mb-1">{details.description}</p>
                          )}
                          <div className="flex items-center gap-4">
                            <span className="text-sm text-muted-foreground">
                              {component.estimatedDuration} minutes • {component.type.replace('_', ' ')}
                            </span>
                            {component.requiredForCompletion && (
                              <span className="text-primary font-medium">Required</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}