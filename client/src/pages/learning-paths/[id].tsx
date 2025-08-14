import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LearningPath } from "@shared/schema";
import { ArrowLeft, BookOpen, Users, Award, Clock, Video, GraduationCap, Users2, CheckCircle2, Lightbulb } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { AssignLearningPathDialog } from "@/components/dialogs/assign-learning-path-dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";

export default function LearningPathDetails() {
  const { user } = useAuth();
  const params = useParams();
  const [, setLocation] = useLocation();
  const pathId = params?.id ? parseInt(params.id) : null;

  const { data: pathData, isLoading } = useQuery({
    queryKey: [`/api/learning-paths/${pathId}`],
    enabled: !!pathId && !isNaN(pathId),
    onSuccess: (data) => {
      console.log("Learning path details loaded:", data);
      console.log("Path components:", data?.components);
      console.log("Component details:", data?.componentDetails);
    },
    onError: (error) => {
      console.error("Error loading learning path details:", error);
    }
  });

  // Load skills for the skill badges
  const { data: skills } = useQuery({
    queryKey: ['/api/skills'],
    enabled: !!pathData && !!pathData.skillIds && pathData.skillIds.length > 0,
  });

  // Add debugging to see the exact data shape
  console.log("Path data from API:", pathData);
  console.log("Path ID from params:", pathId, typeof pathId);
  
  const path = pathData as LearningPath & { 
    assignments?: { 
      employeeAssignments: any[],
      cohortAssignments: any[] 
    },
    componentDetails?: {
      courses: any[],
      webinars: any[],
      assessments: any[],
      coachingTopics: any[]
    }
  };

  const getComponentDetails = (component: { type: string; componentId: number }) => {
    if (!path.componentDetails) {
      console.log(`No componentDetails available for path`);
      return null;
    }

    console.log(`Looking for component of type ${component.type} with id ${component.componentId}`);
    
    let result = null;
    
    switch (component.type) {
      case 'course':
        result = path.componentDetails.courses?.find(c => c.id === component.componentId);
        break;
      case 'webinar':
        result = path.componentDetails.webinars?.find(w => w.id === component.componentId);
        break;
      case 'assessment':
        result = path.componentDetails.assessments?.find(a => a.id === component.componentId);
        break;
      case 'coaching_cohort':
        result = path.componentDetails.coachingTopics?.find(c => c.id === component.componentId);
        break;
    }
    
    console.log(`Found component details:`, result ? 'Yes' : 'No');
    return result;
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

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-1/3 bg-muted rounded"></div>
            <div className="h-4 w-1/2 bg-muted rounded"></div>
            <div className="grid grid-cols-3 gap-4">
              <div className="h-32 bg-muted rounded"></div>
              <div className="h-32 bg-muted rounded"></div>
              <div className="h-32 bg-muted rounded"></div>
            </div>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!path) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold">Learning Path Not Found</h1>
            <p className="text-muted-foreground mt-2">The requested learning path could not be found.</p>
            <Button onClick={() => setLocation("/learning-paths")} className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Learning Paths
            </Button>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }


  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-8">
        {/* Header Area */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center">
            <Button variant="ghost" onClick={() => setLocation("/learning-paths")} className="mr-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold">{path.title}</h1>
                <Badge variant={path.status === 'published' ? 'default' : 'secondary'}>
                  {path.status}
                </Badge>
              </div>
              <p className="text-muted-foreground mt-1">{path.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {user?.isAdmin && (
              <>
                {/* Add debugging info to see the exact ID value being passed */}
                <div className="text-xs text-muted-foreground mb-2">Path ID: {path.id} (type: {typeof path.id})</div>
                <AssignLearningPathDialog pathId={Number(path.id)} />
              </>
            )}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Target Audience */}
            <Card className="bg-white border border-primary/10 overflow-hidden">
              <div className="h-1 bg-primary/20"></div>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  <CardTitle className="text-sm">Target Audience</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{path.targetAudience || "Not specified"}</p>
              </CardContent>
            </Card>

            {/* Quick Info Panel */}
            <Card className="bg-white border border-primary/10 overflow-hidden">
              <div className="h-1 bg-primary/20"></div>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Quick Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Duration */}
                <div className="flex items-center gap-2">
                  <div className="bg-primary/10 p-1.5 rounded-full flex-shrink-0">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Duration</p>
                    <p className="text-sm">{path.estimatedDuration ? `${path.estimatedDuration} hours` : "Not specified"}</p>
                  </div>
                </div>
                
                {/* Completion Criteria */}
                <div className="flex items-center gap-2">
                  <div className="bg-primary/10 p-1.5 rounded-full flex-shrink-0">
                    <Award className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Minimum Score</p>
                    <p className="text-sm">{path.completionCriteria?.minimumScore || 70}%</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="bg-primary/10 p-1.5 rounded-full flex-shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Time Limit</p>
                    <p className="text-sm">{path.completionCriteria?.timeLimit || 30} days</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Skills */}
            {path.skillIds && path.skillIds.length > 0 ? (
              <Card className="bg-white border border-primary/10 overflow-hidden">
                <div className="h-1 bg-primary/20"></div>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-primary" />
                    <CardTitle className="text-sm">Skills</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {path.skillIds.map((skillId, index) => (
                      <Badge key={skillId} variant="outline" className="bg-primary/5 text-primary border-primary/20">
                        {skills?.find(s => s.id === skillId)?.name || `Skill ${skillId}`}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-white border border-primary/10 overflow-hidden">
                <div className="h-1 bg-primary/20"></div>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-primary" />
                    <CardTitle className="text-sm">Skills</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">No skills specified</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Main Content and Assignments */}
          <div className="lg:col-span-3 space-y-6">
            {/* Learning Objectives */}
            {path.objectives && path.objectives.length > 0 && (
              <Card className="bg-white border border-primary/10 overflow-hidden">
                <div className="h-1 bg-primary/20"></div>
                <CardHeader className="pb-3">
                  <CardTitle>Learning Objectives</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc list-inside space-y-2 text-sm">
                    {path.objectives.map((objective, index) => (
                      <li key={index}>{objective}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Learning Path Components */}
            {console.log("Path components:", path.components)}
            {path.components?.sequence && path.components.sequence.length > 0 ? (
              <Card className="bg-white border border-primary/10 overflow-hidden">
                <div className="h-1 bg-primary/20"></div>
                <CardHeader className="pb-3">
                  <CardTitle>Learning Path Components</CardTitle>
                  <CardDescription>Required components are marked with a checkmark</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[350px] pr-2">
                    <div className="space-y-3">
                      {console.log("Components sequence:", path.components.sequence)}
                      {path.components.sequence.map((component, index) => {
                        console.log(`Processing component ${index}:`, component);
                        const details = getComponentDetails(component);
                        const title = details?.title || details?.name || `${component.type.replace('_', ' ')} (ID: ${component.componentId})`;
                        return (
                          <div key={`${component.type}-${component.componentId}-${index}`} 
                               className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-accent/5 transition-colors">
                            <div className="flex-shrink-0 bg-primary/10 p-2 rounded-full">
                              {getComponentIcon(component.type)}
                            </div>
                            <div className="flex-grow">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{title}</span>
                                {component.requiredForCompletion && (
                                  <CheckCircle2 className="h-4 w-4 text-primary" />
                                )}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {details?.description && (
                                  <p className="mb-1">{details.description}</p>
                                )}
                                <div className="flex items-center gap-4 mt-1">
                                  <span className="text-xs inline-flex items-center gap-1">
                                    <Clock className="h-3 w-3 text-muted-foreground" />
                                    {component.estimatedDuration} minutes
                                  </span>
                                  <span className="text-xs inline-flex items-center gap-1">
                                    <BookOpen className="h-3 w-3 text-muted-foreground" />
                                    {component.type.replace('_', ' ')}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-white border border-primary/10 overflow-hidden">
                <div className="h-1 bg-primary/20"></div>
                <CardHeader className="pb-3">
                  <CardTitle>Learning Path Components</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="py-6 text-center text-muted-foreground">
                    No components found for this learning path
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Assignments */}
            {user?.isAdmin && path.assignments && (
              <Card className="bg-white border border-primary/10 overflow-hidden">
                <div className="h-1 bg-primary/20"></div>
                <CardHeader className="pb-3">
                  <CardTitle>Assignments</CardTitle>
                  <CardDescription>Employees and cohorts assigned to this path</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[300px] pr-2">
                    {path.assignments.employeeAssignments?.length > 0 && (
                      <>
                        <h3 className="font-semibold mb-3 text-sm">Individual Assignments</h3>
                        <div className="space-y-3">
                          {path.assignments.employeeAssignments.map((assignment: any) => (
                            <div key={assignment.id} className="p-3 border rounded-lg bg-card">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium">{assignment.employee.name}</p>
                                  <p className="text-xs text-muted-foreground">{assignment.employee.email}</p>
                                </div>
                                <Progress value={assignment.progress || 0} className="w-16 h-2" />
                              </div>
                              <div className="mt-2 text-xs text-muted-foreground flex items-center gap-3">
                                <span>Assigned: {new Date(assignment.assignedAt).toLocaleDateString()}</span>
                                {assignment.completedAt && (
                                  <span>Completed: {new Date(assignment.completedAt).toLocaleDateString()}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {path.assignments.cohortAssignments?.length > 0 && (
                      <>
                        <Separator className="my-4" />
                        <h3 className="font-semibold mb-3 text-sm">Cohort Assignments</h3>
                        <div className="space-y-3">
                          {path.assignments.cohortAssignments.map((assignment: any) => (
                            <div key={assignment.id} className="p-3 border rounded-lg bg-card">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium">{assignment.cohort.name}</p>
                                  <p className="text-xs text-muted-foreground">{assignment.cohort.description}</p>
                                </div>
                              </div>
                              <div className="mt-2 text-xs text-muted-foreground">
                                <span>Assigned: {new Date(assignment.assignedAt).toLocaleDateString()}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {(!path.assignments.employeeAssignments?.length && !path.assignments.cohortAssignments?.length) && (
                      <div className="text-center py-6 text-muted-foreground">
                        No assignments found for this learning path
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}