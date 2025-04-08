import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LearningPath } from "@shared/schema";
import { 
  ArrowLeft, BookOpen, Users, Award, Clock, Video, GraduationCap, 
  Users2, CheckCircle2, Edit, ExternalLink, Lightbulb, 
  CheckSquare, Circle, XCircle, AlertCircle
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { AssignLearningPathDialog } from "@/components/dialogs/assign-learning-path-dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function LearningPathDetails() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const pathId = params?.id ? parseInt(params.id) : null;

  const { data: pathData, isLoading } = useQuery({
    queryKey: [`/api/learning-paths/${pathId}`],
    enabled: !!pathId && !isNaN(pathId),
  });
  
  // Fetch skills for skill mapping display
  const { data: skills } = useQuery<{id: number, name: string}[]>({
    queryKey: ['/api/skill-framework/skills'],
    enabled: !!pathId
  });

  // Fetch component progress if user is logged in
  const { data: componentProgress } = useQuery({
    queryKey: [`/api/learning-paths/${pathId}/progress/${user?.id}`],
    enabled: !!pathId && !!user?.id,
  });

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

  // Mutations for updating component progress
  const updateComponentProgressMutation = useMutation({
    mutationFn: async (data: {
      componentType: string;
      componentId: number;
      completionStatus: 'completed' | 'in_progress' | 'not_started';
      score?: number;
      notes?: string;
    }) => {
      if (!pathId || !user?.id) {
        throw new Error('Missing path ID or user ID');
      }
      
      const response = await apiRequest(`/api/learning-paths/${pathId}/progress`, {
        method: 'POST',
        data: {
          ...data,
          userId: user.id,
          learningPathId: pathId
        }
      });
      
      return response;
    },
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: [`/api/learning-paths/${pathId}/progress/${user?.id}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/learning-paths/${pathId}`] });
      
      toast({
        title: "Progress updated",
        description: "Your progress has been updated successfully.",
      });
    },
    onError: (error) => {
      console.error('Error updating progress:', error);
      toast({
        title: "Failed to update progress",
        description: "There was an error updating your progress. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Get the completion status of a component
  const getComponentStatus = (componentType: string, componentId: number) => {
    if (!componentProgress?.data) return 'not_started';
    
    const progress = componentProgress.data.find(
      (p: any) => p.componentType === componentType && p.componentId === componentId
    );
    
    return progress?.completionStatus || 'not_started';
  };

  // Handle marking a component as complete
  const handleUpdateProgress = (
    e: React.MouseEvent, 
    componentType: string, 
    componentId: number, 
    status: 'completed' | 'in_progress' | 'not_started'
  ) => {
    e.stopPropagation(); // Prevent navigation when clicking the status buttons
    
    updateComponentProgressMutation.mutate({
      componentType,
      componentId,
      completionStatus: status
    });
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
  
  // Return status icon based on completion status
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckSquare className="h-5 w-5 text-green-500" />;
      case 'in_progress':
        return <Circle className="h-5 w-5 text-yellow-500" />;
      case 'not_started':
        return <Circle className="h-5 w-5 text-gray-300" />;
      default:
        return <Circle className="h-5 w-5 text-gray-300" />;
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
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
          <div className="flex items-center gap-4">
            <Badge variant={path.status === 'published' ? 'default' : 'secondary'}>
              {path.status}
            </Badge>
            {user?.isAdmin && (
              <>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => navigate(`/learning-paths/edit/${path.id}`)}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                <AssignLearningPathDialog pathId={path.id} />
              </>
            )}
          </div>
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
              <CardTitle>Completion Criteria</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p>Minimum Score: {path.completionCriteria?.minimumScore || 70}%</p>
                <p>Time Limit: {path.completionCriteria?.timeLimit || 30} days</p>
              </div>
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
        
        {/* Skills Section */}
        {path.skillIds && path.skillIds.length > 0 && (
          <Card className="mb-8">
            <CardHeader className="flex flex-row items-center space-x-4">
              <Lightbulb className="h-5 w-5 text-primary" />
              <CardTitle>Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {path.skillIds.map((skillId) => {
                  // Find skill name from skills data
                  const skill = skills?.find((s: {id: number, name: string}) => s.id === skillId);
                  return (
                    <Badge key={skillId} variant="secondary">
                      {skill?.name || `Skill ID: ${skillId}`}
                    </Badge>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* User Progress Summary Card */}
        {user && !user.isAdmin && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Your Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">Overall Progress</span>
                    <span className="text-sm font-medium">
                      {componentProgress?.data ? 
                        Math.round((componentProgress.data.filter((p: any) => p.completionStatus === 'completed').length / 
                        (path.components?.sequence?.length || 1)) * 100) : 0}%
                    </span>
                  </div>
                  <Progress 
                    value={componentProgress?.data ? 
                      (componentProgress.data.filter((p: any) => p.completionStatus === 'completed').length / 
                      (path.components?.sequence?.length || 1)) * 100 : 0} 
                  />
                </div>
                
                <div className="space-y-4">
                  <h3 className="text-sm font-medium">Upcoming Actions</h3>
                  
                  {path.components?.sequence?.filter(component => {
                    const status = getComponentStatus(component.type, component.componentId);
                    return status !== 'completed'; 
                  }).slice(0, 3).map((component, index) => {
                    const details = getComponentDetails(component);
                    const title = details?.title || details?.name || `${component.type.replace('_', ' ')} (ID: ${component.componentId})`;
                    const status = getComponentStatus(component.type, component.componentId);
                    
                    return (
                      <div key={`upcoming-${index}`} className="flex items-center justify-between border-b pb-2">
                        <div className="flex items-center gap-2">
                          {getComponentIcon(component.type)}
                          <span className="text-sm">{title}</span>
                        </div>
                        <Badge variant={status === 'in_progress' ? 'default' : 'outline'}>
                          {status === 'in_progress' ? 'In Progress' : 'Not Started'}
                        </Badge>
                      </div>
                    );
                  })}
                  
                  {path.components?.sequence?.filter(component => {
                    const status = getComponentStatus(component.type, component.componentId);
                    return status !== 'completed'; 
                  }).length === 0 && (
                    <div className="text-sm text-muted-foreground text-center py-2">
                      No upcoming actions. You've completed all components!
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            {path.components?.sequence && path.components.sequence.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Learning Path Components</CardTitle>
                  <CardDescription>Required components are marked with a checkmark</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[500px] pr-4">
                    <div className="space-y-4">
                      {path.components.sequence.map((component, index) => {
                        const details = getComponentDetails(component);
                        const title = details?.title || details?.name || `${component.type.replace('_', ' ')} (ID: ${component.componentId})`;
                        
                        // Determine link path based on component type
                        let linkPath = "";
                        switch (component.type) {
                          case 'course':
                            linkPath = `/courses/${component.componentId}`;
                            break;
                          case 'webinar':
                            linkPath = `/webinars/${component.componentId}`;
                            break;
                          case 'assessment':
                            linkPath = `/assessments/${component.componentId}`;
                            break;
                          case 'coaching_cohort':
                            linkPath = `/coaching-cohorts/${component.componentId}`;
                            break;
                          default:
                            linkPath = "";
                        }
                        
                        const status = getComponentStatus(component.type, component.componentId);
                      
                        return (
                          <div 
                            key={`${component.type}-${component.componentId}-${index}`} 
                            className={`flex items-start space-x-4 p-4 border rounded-lg hover:bg-accent/5 transition-colors ${linkPath ? 'cursor-pointer' : ''}`}
                            onClick={() => linkPath && navigate(linkPath)}
                          >
                            <div className="flex-shrink-0">
                              {getComponentIcon(component.type)}
                            </div>
                            <div className="flex-grow">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{title}</span>
                                {linkPath && (
                                  <HoverCard>
                                    <HoverCardTrigger>
                                      <ExternalLink className="h-3.5 w-3.5 text-muted-foreground cursor-pointer" />
                                    </HoverCardTrigger>
                                    <HoverCardContent className="w-80">
                                      <div className="flex justify-between space-x-4">
                                        <div className="space-y-1">
                                          <h4 className="text-sm font-semibold">View Details</h4>
                                          <p className="text-xs text-muted-foreground">
                                            Click to view the full details of this {component.type.replace('_', ' ')}
                                          </p>
                                        </div>
                                      </div>
                                    </HoverCardContent>
                                  </HoverCard>
                                )}
                                {component.requiredForCompletion && (
                                  <HoverCard>
                                    <HoverCardTrigger>
                                      <CheckCircle2 className="h-4 w-4 text-primary" />
                                    </HoverCardTrigger>
                                    <HoverCardContent className="w-80">
                                      <p className="text-sm">This component is required for path completion</p>
                                    </HoverCardContent>
                                  </HoverCard>
                                )}
                                <div className="ml-auto">
                                  {getStatusIcon(status)}
                                </div>
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {details?.description && (
                                  <p className="mb-1">{details.description}</p>
                                )}
                                <div className="flex items-center justify-between mt-2">
                                  <span className="text-sm">
                                    {component.estimatedDuration} minutes • {component.type.replace('_', ' ')}
                                  </span>
                                  
                                  {/* Progress Update Controls */}
                                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                    <Button
                                      variant={status === 'not_started' ? 'outline' : 'ghost'}
                                      size="sm"
                                      onClick={(e) => handleUpdateProgress(e, component.type, component.componentId, 'not_started')}
                                    >
                                      <Circle className="h-4 w-4 text-gray-400 mr-1" />
                                      Not Started
                                    </Button>
                                    <Button
                                      variant={status === 'in_progress' ? 'outline' : 'ghost'}
                                      size="sm"
                                      onClick={(e) => handleUpdateProgress(e, component.type, component.componentId, 'in_progress')}
                                    >
                                      <Circle className="h-4 w-4 text-yellow-500 mr-1" />
                                      In Progress
                                    </Button>
                                    <Button
                                      variant={status === 'completed' ? 'outline' : 'ghost'}
                                      size="sm"
                                      onClick={(e) => handleUpdateProgress(e, component.type, component.componentId, 'completed')}
                                    >
                                      <CheckSquare className="h-4 w-4 text-green-500 mr-1" />
                                      Completed
                                    </Button>
                                  </div>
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
              <Card>
                <CardHeader>
                  <CardTitle>Learning Path Components</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="py-8 text-center text-muted-foreground">
                    No components found for this learning path
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {user?.isAdmin && path.assignments && (
            <Card>
              <CardHeader>
                <CardTitle>Assignments</CardTitle>
                <CardDescription>Employees and cohorts assigned to this path</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px] pr-4">
                  {path.assignments.employeeAssignments?.length > 0 && (
                    <>
                      <h3 className="font-semibold mb-4">Individual Assignments</h3>
                      <div className="space-y-4">
                        {path.assignments.employeeAssignments.map((assignment: any) => (
                          <div key={assignment.id} className="p-4 border rounded-lg">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">{assignment.employee.name}</p>
                                <p className="text-sm text-muted-foreground">{assignment.employee.email}</p>
                              </div>
                              <Progress value={assignment.progress || 0} className="w-20" />
                            </div>
                            <div className="mt-2 text-sm">
                              <p>Assigned: {new Date(assignment.assignedAt).toLocaleDateString()}</p>
                              {assignment.completedAt && (
                                <p>Completed: {new Date(assignment.completedAt).toLocaleDateString()}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {path.assignments.cohortAssignments?.length > 0 && (
                    <>
                      <Separator className="my-6" />
                      <h3 className="font-semibold mb-4">Cohort Assignments</h3>
                      <div className="space-y-4">
                        {path.assignments.cohortAssignments.map((assignment: any) => (
                          <div key={assignment.id} className="p-4 border rounded-lg">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">{assignment.cohort.name}</p>
                                <p className="text-sm text-muted-foreground">{assignment.cohort.description}</p>
                              </div>
                            </div>
                            <div className="mt-2 text-sm">
                              <p>Assigned: {new Date(assignment.assignedAt).toLocaleDateString()}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {(!path.assignments.employeeAssignments?.length && !path.assignments.cohortAssignments?.length) && (
                    <div className="text-center py-8 text-muted-foreground">
                      No assignments found for this learning path
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}