import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Assessment, insertAssessmentSchema, Skill, LearningPath } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, ClipboardList, Clock, Target, Lightbulb, AlertCircle, CheckCircle, Timer, Link as LinkIcon, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { MultiSelect } from "@/components/ui/multi-select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AssessmentButton from "@/components/assessments/AssessmentButton";

// Interface for assessment assignments
interface AssessmentAssignment {
  id: number;
  assessmentId: number;
  assignedToUserId: number;
  assignedByUserId: number; 
  status: "pending" | "in_progress" | "completed" | "expired";
  completedAt: string | null;
  expiresAt: string | null;
  createdAt: string | null;
  assessment?: Assessment;
}

// Add interface for skill option
interface SkillOption {
  value: string;
  label: string;
}

const ASSESSMENT_TYPES = [
  "quiz",
  "project",
  "peer-review",
  "360-assessment",
  "360-feedback",
  "external"
] as const;

// Helper to get status badge
function getStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return <Badge variant="outline" className="flex items-center gap-1"><Timer className="h-3 w-3" /> Pending</Badge>;
    case "in_progress":
      return <Badge variant="secondary" className="flex items-center gap-1"><Clock className="h-3 w-3" /> In Progress</Badge>;
    case "completed":
      return <Badge variant="outline" className="flex items-center gap-1 bg-green-100 text-green-800"><CheckCircle className="h-3 w-3" /> Completed</Badge>;
    case "expired":
      return <Badge variant="destructive" className="flex items-center gap-1"><AlertCircle className="h-3 w-3" /> Expired</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

// Format date helper
function formatDate(dateString: string | null) {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString();
}

export default function AssessmentsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("assigned");
  const [statusFilter, setStatusFilter] = useState("all");

  // Get user's direct 360-degree assessment assignments
  const { data: assessmentAssignments, isLoading: isLoadingAssignments } = useQuery<{success: boolean, data: AssessmentAssignment[]}>({
    queryKey: ["/api/assessments-360/user/assignments"],
    enabled: !!user?.id,
  });
  
  // Get user's standard assessment assignments 
  const { data: standardAssignments, isLoading: isLoadingStandardAssignments } = useQuery<{success: boolean, data: AssessmentAssignment[]}>({
    queryKey: ["/api/assessment-assignments"],
    enabled: !!user?.id,
  });
  
  // Get learning path components including assessments
  const { data: userComponents, isLoading: isLoadingComponents } = useQuery<{
    success: boolean;
    courses: {
      id: number;
      title: string;
      description: string;
    }[];
    assessments: {
      id: number;
      title: string;
      description: string;
      type: string;
    }[];
    webinars: {
      id: number;
      title: string;
      description: string;
    }[];
    coachingTopics: any[];
  }>({
    queryKey: [`/api/learning-paths/components/${user?.id}`],
    enabled: !!user?.id
  });

  // Get all standard assessments (admin only)
  const { data: assessmentsResponse, isLoading: isLoadingAllAssessments } = useQuery<{success: boolean, data: Assessment[]}>({
    queryKey: ["/api/assessments"],
    enabled: !!user?.isAdmin,
  });
  
  // Extract assessments data from response
  const allAssessments = assessmentsResponse?.success ? assessmentsResponse.data : [];

  // Get all 360 assessments (admin only)
  const { data: all360Assessments, isLoading: isLoading360Assessments } = useQuery<{success: boolean, data: Assessment[]}>({
    queryKey: ["/api/assessments-360"],
    enabled: !!user?.isAdmin,
  });

  // Add query for skills and learning paths (for admin only)
  const { data: skills } = useQuery<Skill[]>({
    queryKey: ['/api/skills'],
    enabled: user?.isAdmin,
  });

  const { data: learningPaths } = useQuery<LearningPath[]>({
    queryKey: ['/api/learning-paths'],
    enabled: user?.isAdmin,
  });

  const skillOptions = skills?.map(skill => ({
    value: skill.id.toString(),
    label: skill.name
  })) || [];
  
  const learningPathOptions = learningPaths?.map(path => ({
    value: path.id.toString(),
    label: path.title
  })) || [];

  // State to conditionally show fields based on assessment type
  const [showExternalLinkField, setShowExternalLinkField] = useState(false);
  
  const form = useForm({
    resolver: zodResolver(insertAssessmentSchema),
    defaultValues: {
      title: "",
      description: "",
      type: "quiz",
      skillIds: [],
      duration: 60,
      passingScore: 70,
      questions: [],
      isActive: true,
      learningPathIds: [],
      externalLink: "",
    },
  });
  
  // Update form fields when assessment type changes
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === 'type') {
        setShowExternalLinkField(value.type === 'external');
      }
    });
    return () => subscription.unsubscribe();
  }, [form.watch]);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log("Submitting assessment data:", data);
      return await apiRequest("/api/assessments", {
        method: "POST",
        body: JSON.stringify(data)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/assessments"] });
      setOpen(false);
      form.reset();
      toast({ title: "Assessment created successfully" });
    },
    onError: (error: Error) => {
      console.error("Assessment creation error:", error);
      toast({
        title: "Failed to create assessment",
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const onSubmit = (data: any) => {
    // Ensure numerical fields are properly parsed
    const formattedData = {
      ...data,
      duration: parseInt(data.duration, 10),
      passingScore: parseInt(data.passingScore, 10)
    };
    console.log("Form submitted with data:", formattedData);
    createMutation.mutate(formattedData);
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Assessments</h1>
            <p className="text-muted-foreground">
              {user?.isAdmin
                ? "Create and manage learning assessments"
                : "View and complete your assigned assessments"
              }
            </p>
          </div>
          {user?.isAdmin && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Assessment
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create Assessment</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Assessment Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {ASSESSMENT_TYPES.map((type) => (
                                <SelectItem key={type} value={type}>
                                  {type.charAt(0).toUpperCase() + type.slice(1)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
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
                              value={field.value || ''} 
                              onChange={(e) => field.onChange(parseInt(e.target.value, 10) || '')}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="passingScore"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Passing Score (%)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              {...field} 
                              value={field.value || ''} 
                              onChange={(e) => field.onChange(parseInt(e.target.value, 10) || '')}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="skillIds"
                      render={({ field }) => {
                        const selectedSkills = field.value && Array.isArray(field.value) ? field.value : [];
                        return (
                          <FormItem>
                            <FormLabel>Skills</FormLabel>
                            <FormControl>
                              <MultiSelect
                                options={skillOptions}
                                selected={selectedSkills.map(id => ({
                                  value: String(id),
                                  label: skillOptions.find(opt => opt.value === String(id))?.label || String(id)
                                }))}
                                onChange={selected => field.onChange(selected.map(s => parseInt(s.value)))}
                                placeholder="Select skills..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                    
                    {/* Learning Path selection */}
                    <FormField
                      control={form.control}
                      name="learningPathIds"
                      render={({ field }) => {
                        const selectedPaths = field.value && Array.isArray(field.value) ? field.value : [];
                        return (
                          <FormItem>
                            <FormLabel>Link to Learning Paths</FormLabel>
                            <FormControl>
                              <MultiSelect
                                options={learningPathOptions}
                                selected={selectedPaths.map(id => ({
                                  value: String(id),
                                  label: learningPathOptions.find(opt => opt.value === String(id))?.label || String(id)
                                }))}
                                onChange={selected => field.onChange(selected.map(s => parseInt(s.value)))}
                                placeholder="Select learning paths..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                    
                    {/* External Link for external assessments */}
                    {showExternalLinkField && (
                      <FormField
                        control={form.control}
                        name="externalLink"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>External Assessment Link</FormLabel>
                            <div className="flex gap-2 items-center">
                              <FormControl>
                                <Input {...field} placeholder="https://example.com/assessment" />
                              </FormControl>
                              <LinkIcon className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    
                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Create Assessment
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {user?.isAdmin ? (
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger value="all" onClick={() => setActiveTab("all")}>All Assessments</TabsTrigger>
              <TabsTrigger value="assigned" onClick={() => setActiveTab("assigned")}>Assigned Assessments</TabsTrigger>
            </TabsList>
            
            <TabsContent value="all" className="mt-0">
              <div className="mb-4">
                <h2 className="text-xl font-medium flex items-center">
                  All Assessments
                  {allAssessments && all360Assessments?.data && (
                    <Badge className="ml-2" variant="default">{allAssessments.length + all360Assessments.data.length}</Badge>
                  )}
                </h2>
              </div>
              
              {isLoadingAllAssessments || isLoading360Assessments ? (
                <div className="flex justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : (!allAssessments || allAssessments.length === 0) && (!all360Assessments?.data || all360Assessments.data.length === 0) ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">
                    No assessments found. Create one to get started.
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  {/* Standard assessments */}
                  {allAssessments && allAssessments.map((assessment) => (
                    <Card
                      key={`assessment-${assessment.id}`}
                      className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-blue-50"
                      onClick={(e) => {
                        // For external assessments, only navigate when View Details is explicitly clicked
                        if (assessment.type === "external" && assessment.externalLink) {
                          // Stop propagation to prevent navigation
                          e.stopPropagation();
                          
                          // Show the "Start Assessment" button handling the redirection
                          return;
                        }
                        
                        // For non-external assessments, navigate to details page
                        navigate(`/assessments/${assessment.id}`);
                      }}
                    >
                      <CardHeader>
                        <CardTitle>{assessment.title || "Untitled Assessment"}</CardTitle>
                        <CardDescription>{assessment.description || "No description available"}</CardDescription>
                      </CardHeader>
                      <CardContent className="flex-1">
                        <div className="space-y-4">
                          <div className="flex flex-col gap-2">
                            <div className="text-sm font-medium">Type</div>
                            <div className="text-sm capitalize">{assessment.type}</div>
                          </div>
                          {assessment.type === "external" && assessment.externalLink && (
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">External Link</div>
                              <div className="text-sm flex items-center">
                                <ExternalLink className="h-3 w-3 mr-1 text-blue-500" />
                                <a 
                                  href={assessment.externalLink} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-500 hover:underline"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {assessment.externalLink.length > 30 
                                    ? assessment.externalLink.substring(0, 30) + "..." 
                                    : assessment.externalLink}
                                </a>
                              </div>
                            </div>
                          )}
                          <div className="flex flex-col gap-2">
                            <div className="text-sm font-medium">Created</div>
                            <div className="text-sm">{assessment.createdAt ? formatDate(assessment.createdAt.toString()) : "N/A"}</div>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter>
                        <div className="flex space-x-2 w-full">
                          {assessment.type === "external" && assessment.externalLink ? (
                            <>
                              <Button 
                                variant="outline" 
                                className="flex-1"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/assessments/${assessment.id}`);
                                }}
                              >
                                View Details
                              </Button>
                              <Button
                                variant="default"
                                className="flex-1 bg-green-600 hover:bg-green-700"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  // First update status to in_progress, then redirect
                                  const updateStatus = async () => {
                                    try {
                                      await apiRequest(`/api/assessment-assignments/status-update/${assessment.id}`, {
                                        method: "PATCH",
                                        body: JSON.stringify({ status: "in_progress" })
                                      });
                                    } catch (error) {
                                      console.error("Error updating status:", error);
                                      // Continue with redirect even if status update fails
                                    } finally {
                                      window.open(assessment.externalLink, "_blank");
                                    }
                                  };
                                  updateStatus();
                                }}
                              >
                                <ExternalLink className="h-4 w-4 mr-2" />
                                Start Assessment
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button 
                                variant="outline" 
                                className="flex-1"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/assessments/${assessment.id}`);
                                }}
                              >
                                View Details
                              </Button>
                              <Button
                                variant="outline"
                                className="flex-1"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/assessments/${assessment.id}/assign`);
                                }}
                              >
                                View Assignments
                              </Button>
                            </>
                          )}
                        </div>
                      </CardFooter>
                    </Card>
                  ))}

                  {/* 360 assessments */}
                  {all360Assessments?.data && all360Assessments.data.map((assessment) => (
                    <Card
                      key={`360-assessment-${assessment.id}`}
                      className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow border-blue-200"
                      onClick={() => navigate(`/assessments/${assessment.id}`)}
                    >
                      <CardHeader className="bg-blue-50 rounded-t-lg">
                        <div className="flex items-center justify-between">
                          <CardTitle>{assessment.title || "Untitled 360 Assessment"}</CardTitle>
                          <Badge variant="outline" className="bg-blue-100 text-blue-700">360°</Badge>
                        </div>
                        <CardDescription>{assessment.description || "No description available"}</CardDescription>
                      </CardHeader>
                      <CardContent className="flex-1">
                        <div className="space-y-4">
                          <div className="flex flex-col gap-2">
                            <div className="text-sm font-medium">Type</div>
                            <div className="text-sm capitalize">{assessment.type}</div>
                          </div>
                          <div className="flex flex-col gap-2">
                            <div className="text-sm font-medium">Created</div>
                            <div className="text-sm">{assessment.createdAt ? formatDate(assessment.createdAt.toString()) : "N/A"}</div>
                          </div>
                          {assessment.maxRespondents && (
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">Max Respondents</div>
                              <div className="text-sm">{assessment.maxRespondents}</div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                      <CardFooter>
                        <div className="flex space-x-2 w-full">
                          <Button 
                            variant="outline" 
                            className="flex-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/assessments/${assessment.id}`);
                            }}
                          >
                            View Details
                          </Button>
                          <Button
                            variant="outline"
                            className="flex-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/assessments/${assessment.id}/assign`);
                            }}
                          >
                            View Assignments
                          </Button>
                        </div>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="assigned" className="mt-0">
              <div className="mb-4">
                <h2 className="text-xl font-medium flex items-center">
                  Assigned Assessments
                  {assessmentAssignments?.data && assessmentAssignments.data.length > 0 && (
                    <Badge className="ml-2" variant="default">{assessmentAssignments.data.length}</Badge>
                  )}
                </h2>
              </div>
              
              {isLoadingAssignments ? (
                <div className="flex justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : !assessmentAssignments?.data || assessmentAssignments.data.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">
                    You don't have any assessments assigned to you
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  {assessmentAssignments.data.map((assignment) => (
                    <Card
                      key={assignment.id}
                      className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-blue-50"
                      onClick={(e) => {
                        // For external assessments, check if there's an external link
                        if (assignment.assessment?.type === "external" && assignment.assessment?.externalLink) {
                          // Stop propagation to prevent navigation
                          e.stopPropagation();
                          
                          // The button will handle the redirection
                          return;
                        }
                        
                        // For non-external assessments, navigate to details page
                        navigate(`/assessment-assignments/${assignment.id}`);
                      }}
                    >
                      <CardHeader>
                        <CardTitle>{assignment.assessment?.title || "Untitled Assessment"}</CardTitle>
                        <CardDescription>{assignment.assessment?.description || "No description available"}</CardDescription>
                      </CardHeader>
                      <CardContent className="flex-1">
                        <div className="space-y-4">
                          <div className="flex flex-col gap-2">
                            <div className="text-sm font-medium">Status</div>
                            <div>{getStatusBadge(assignment.status)}</div>
                          </div>
                          {assignment.expiresAt && (
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">Due Date</div>
                              <div className="text-sm">{formatDate(assignment.expiresAt)}</div>
                            </div>
                          )}
                          <div className="flex flex-col gap-2">
                            <div className="text-sm font-medium">Assigned On</div>
                            <div className="text-sm">{formatDate(assignment.createdAt)}</div>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Button 
                          variant="outline" 
                          className="w-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/assessment-assignments/${assignment.id}`);
                          }}
                        >
                          {assignment.status === "pending" ? "Start Assessment" : "View Assessment"}
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          /* Regular user view - assessments with status filtering */
          <>
            <div className="mb-4">
              <h2 className="text-xl font-medium flex items-center">
                My Assessments
                {/* Count total assessments from all sources */}
                {((assessmentAssignments?.data?.length || 0) + 
                  (standardAssignments?.data?.length || 0) + 
                  (userComponents?.assessments?.length || 0)) > 0 && (
                  <Badge className="ml-2" variant="default">
                    {(assessmentAssignments?.data?.length || 0) + 
                     (standardAssignments?.data?.length || 0) + 
                     (userComponents?.assessments?.length || 0)}
                  </Badge>
                )}
              </h2>
            </div>
            
            {/* Status filter tabs for regular users */}
            <Tabs defaultValue="all" className="w-full mb-6">
              <TabsList>
                <TabsTrigger value="all" onClick={() => setStatusFilter("all")}>All</TabsTrigger>
                <TabsTrigger value="not_started" onClick={() => setStatusFilter("not_started")}>Not Started</TabsTrigger>
                <TabsTrigger value="in_progress" onClick={() => setStatusFilter("in_progress")}>In Progress</TabsTrigger>
                <TabsTrigger value="completed" onClick={() => setStatusFilter("completed")}>Completed</TabsTrigger>
              </TabsList>
            </Tabs>

            {(isLoadingAssignments || isLoadingStandardAssignments || isLoadingComponents) ? (
              <div className="flex justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (!assessmentAssignments?.data || assessmentAssignments.data.length === 0) && 
                 (!standardAssignments?.data || standardAssignments.data.length === 0) && 
                 (!userComponents?.assessments || userComponents.assessments.length === 0) ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">
                  You don't have any assessments assigned to you
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {/* 360-degree assessments - filtered by status */}
                {assessmentAssignments?.data && assessmentAssignments.data
                  .filter(assignment => {
                    if (statusFilter === "all") return true;
                    if (statusFilter === "not_started") return assignment.status === "pending";
                    if (statusFilter === "in_progress") return assignment.status === "in_progress";
                    if (statusFilter === "completed") return assignment.status === "completed";
                    return true;
                  })
                  .map((assignment) => (
                    <Card
                      key={`360-${assignment.id}`}
                      className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-blue-50"
                      onClick={() => navigate(`/assessment-assignments/${assignment.id}`)}
                    >
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle>{assignment.assessment?.title || "Untitled Assessment"}</CardTitle>
                          <Badge className="bg-blue-50 text-blue-600 hover:bg-blue-50 border border-blue-200">360°</Badge>
                        </div>
                        <CardDescription>{assignment.assessment?.description || "No description available"}</CardDescription>
                      </CardHeader>
                      <CardContent className="flex-1">
                        <div className="space-y-4">
                          <div className="flex flex-col gap-2">
                            <div className="text-sm font-medium">Status</div>
                            <div>{getStatusBadge(assignment.status)}</div>
                          </div>
                          {assignment.expiresAt && (
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">Due Date</div>
                              <div className="text-sm">{formatDate(assignment.expiresAt)}</div>
                            </div>
                          )}
                          <div className="flex flex-col gap-2">
                            <div className="text-sm font-medium">Assigned On</div>
                            <div className="text-sm">{formatDate(assignment.createdAt)}</div>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Button 
                          variant="outline" 
                          className="w-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/assessment-assignments/${assignment.id}`);
                          }}
                        >
                          {assignment.status === "pending" ? "Start Assessment" : "View Assessment"}
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                
                {/* Standard assessment assignments - filtered by status */}
                {standardAssignments?.data && standardAssignments.data
                  .filter(assignment => {
                    if (statusFilter === "all") return true;
                    if (statusFilter === "not_started") return assignment.status === "pending";
                    if (statusFilter === "in_progress") return assignment.status === "in_progress";
                    if (statusFilter === "completed") return assignment.status === "completed";
                    return true;
                  })
                  .map((assignment) => (
                    <Card
                      key={`standard-${assignment.id}`}
                      className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-blue-50"
                      onClick={() => navigate(`/assessment-assignments/${assignment.id}`)}
                    >
                      <CardHeader>
                        <CardTitle>{assignment.assessment?.title || "Untitled Assessment"}</CardTitle>
                        <CardDescription>{assignment.assessment?.description || "No description available"}</CardDescription>
                      </CardHeader>
                      <CardContent className="flex-1">
                        <div className="space-y-4">
                          <div className="flex flex-col gap-2">
                            <div className="text-sm font-medium">Status</div>
                            <div>{getStatusBadge(assignment.status)}</div>
                          </div>
                          {assignment.expiresAt && (
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">Due Date</div>
                              <div className="text-sm">{formatDate(assignment.expiresAt)}</div>
                            </div>
                          )}
                          <div className="flex flex-col gap-2">
                            <div className="text-sm font-medium">Assigned On</div>
                            <div className="text-sm">{formatDate(assignment.createdAt)}</div>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Button 
                          variant="outline" 
                          className="w-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/assessment-assignments/${assignment.id}`);
                          }}
                        >
                          {assignment.status === "completed" ? "View Results" : "Start Assessment"}
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                
                {/* Assessments from learning paths - for learning path components we can't filter by status
                    since they don't have a status field in the same way as the assignments, so we show them
                    only for "all" and "not_started" filters */}
                {userComponents?.assessments && 
                  userComponents.assessments
                    .filter((assessment) => {
                      // For learning path assessments, show based on the status filter
                      // Since learning path assessments don't have a direct status field,
                      // we treat them as "not_started" by default
                      if (statusFilter === "all") return true;
                      return statusFilter === "not_started";
                    })
                    .map((assessment) => (
                      <Card
                        key={`learning-path-${assessment.id}`}
                        className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-blue-50"
                        onClick={() => navigate(`/assessments/${assessment.id}`)}
                      >
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle>{assessment.title || "Untitled Assessment"}</CardTitle>
                            <Badge className="bg-green-50 text-green-600 hover:bg-green-50 border border-green-200">Learning Path</Badge>
                          </div>
                          <CardDescription>{assessment.description || "No description available"}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1">
                          <div className="space-y-4">
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">Type</div>
                              <div className="text-sm capitalize">{assessment.type || "Standard"}</div>
                            </div>
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">Status</div>
                              <div>{getStatusBadge("pending")}</div>
                            </div>
                          </div>
                        </CardContent>
                        <CardFooter>
                          <Button 
                            variant="outline" 
                            className="w-full"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/assessments/${assessment.id}`);
                            }}
                          >
                            Start Assessment
                          </Button>
                        </CardFooter>
                      </Card>
                    ))}
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}