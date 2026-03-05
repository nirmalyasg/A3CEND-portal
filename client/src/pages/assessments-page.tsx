import { useState, useEffect } from "react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Assessment,
  insertAssessmentSchema,
  Skill,
  LearningPath,
} from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  Plus,
  ClipboardList,
  Clock,
  Target,
  Lightbulb,
  AlertCircle,
  CheckCircle,
  Timer,
  Link as LinkIcon,
  ExternalLink,
  Zap,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { MultiSelect } from "@/components/ui/multi-select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AssessmentButton from "@/components/assessments/AssessmentButton";
import { AssessmentsAssignedToCoachees } from "@/pages/admin-assessment-assignments.tsx";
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
  "360-assessment",
  "external",
  "micro-assessment",
] as const;

// const ASSESSMENT_TYPES = [
//   "quiz",
//   "project",
//   "peer-review",
//   "360-assessment",
//   "360-feedback",
//   "external",
//   "micro-assessment",
// ] as const;

// Helper to get status badge with refined styling
function getStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return (
        <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0 font-medium px-3 py-1">
          Pending
        </Badge>
      );
    case "in_progress":
      return (
        <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-0 font-medium px-3 py-1">
          In Progress
        </Badge>
      );
    case "completed":
      return (
        <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-0 font-medium px-3 py-1 flex items-center gap-1">
          <CheckCircle className="h-3 w-3" /> Completed
        </Badge>
      );
    case "expired":
      return (
        <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-0 font-medium px-3 py-1">
          Expired
        </Badge>
      );
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

// Format date helper with M/D/YYYY format
function formatDate(dateString: string | null) {
  if (!dateString) return "";
  const date = new Date(dateString);
  return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
}

// New refined My Assessments Section component
interface MyAssessmentsSectionProps {
  assessmentAssignments: { success: boolean; data: AssessmentAssignment[] } | undefined;
  standardAssignments: { success: boolean; data: AssessmentAssignment[] } | undefined;
  userComponents: {
    courses: { id: number; title: string; description: string }[];
    assessments: { id: number; title: string; description: string; type: string }[];
    webinars: { id: number; title: string; description: string }[];
    coachingTopics: any[];
  } | undefined;
  isLoading: boolean;
  statusFilter: string;
  setStatusFilter: (filter: string) => void;
  navigate: (path: string) => void;
  coachId?: number;
}

function MyAssessmentsSection({
  assessmentAssignments,
  standardAssignments,
  userComponents,
  isLoading,
  statusFilter,
  setStatusFilter,
  navigate,
  coachId,
}: MyAssessmentsSectionProps) {
  // Create pseudo-assignments from learning path assessments for unified handling
  const learningPathAssignments: AssessmentAssignment[] = (userComponents?.assessments || []).map((assessment) => ({
    id: assessment.id,
    assessmentId: assessment.id,
    assignedToUserId: 0,
    assignedByUserId: 0,
    status: "pending" as const,
    completedAt: null,
    expiresAt: null,
    createdAt: null,
    assessment: {
      id: assessment.id,
      title: assessment.title,
      description: assessment.description,
      type: assessment.type,
    } as Assessment,
  }));

  // Combine all assessments for counting (including learning path assessments)
  const allAssignments = [
    ...(assessmentAssignments?.data || []),
    ...(standardAssignments?.data?.filter(a => a.assessment?.type !== "micro-assessment") || []),
    ...learningPathAssignments,
  ];

  // Count assessments by status
  const counts = {
    all: allAssignments.length,
    pending: allAssignments.filter(a => a.status === "pending").length,
    in_progress: allAssignments.filter(a => a.status === "in_progress").length,
    completed: allAssignments.filter(a => a.status === "completed").length,
  };

  // Filter assignments based on status filter
  const filterAssignment = (assignment: AssessmentAssignment) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "pending") return assignment.status === "pending";
    if (statusFilter === "in_progress") return assignment.status === "in_progress";
    if (statusFilter === "completed") return assignment.status === "completed";
    return true;
  };

  // Get action button based on status
  const getActionButton = (assignment: AssessmentAssignment) => {
    const isExternal = assignment.assessment?.type === "external";
    const externalLink = assignment.assessment?.externalLink;

    if (assignment.status === "completed") {
      return (
        <Button
          size="sm"
          className="bg-[#F97316] hover:bg-[#EA580C] text-white rounded-full px-4"
          onClick={(e) => {
            e.stopPropagation();
            if (isExternal && externalLink) {
              window.open(externalLink, "_blank");
            } else {
              navigate(`/assessment-assignments/${assignment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`);
            }
          }}
          data-testid={`button-view-results-${assignment.id}`}
        >
          View Results
        </Button>
      );
    }

    if (assignment.status === "in_progress") {
      return (
        <Button
          size="sm"
          className="bg-[#F97316] hover:bg-[#EA580C] text-white rounded-full px-4"
          onClick={(e) => {
            e.stopPropagation();
            if (isExternal && externalLink) {
              window.open(externalLink, "_blank");
            } else {
              navigate(`/assessment-assignments/${assignment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`);
            }
          }}
          data-testid={`button-continue-${assignment.id}`}
        >
          Continue
        </Button>
      );
    }

    return (
      <Button
        size="sm"
        className="bg-[#F97316] hover:bg-[#EA580C] text-white rounded-full px-4"
        onClick={(e) => {
          e.stopPropagation();
          if (isExternal && externalLink) {
            window.open(externalLink, "_blank");
          } else {
            navigate(`/assessment-assignments/${assignment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`);
          }
        }}
        data-testid={`button-start-${assignment.id}`}
      >
        Start
      </Button>
    );
  };

  // Render assessment row
  const renderAssessmentRow = (assignment: AssessmentAssignment, key: string) => {
    const isExternal = assignment.assessment?.type === "external";

    return (
      <div
        key={key}
        className="bg-white rounded-lg border border-gray-100 p-5 hover:shadow-md transition-shadow cursor-pointer"
        onClick={() => {
          if (!(isExternal && assignment.assessment?.externalLink)) {
            navigate(`/assessment-assignments/${assignment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`);
          }
        }}
        data-testid={`card-assessment-${assignment.id}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-gray-900 text-base">
                {assignment.assessment?.title || "Untitled Assessment"}
              </h3>
              {isExternal && (
                <Badge className="bg-teal-100 text-teal-700 hover:bg-teal-100 border-0 text-xs px-2 py-0.5 flex items-center gap-1">
                  <ExternalLink className="h-3 w-3" />
                  External
                </Badge>
              )}
            </div>
            <p className="text-gray-500 text-sm line-clamp-2">
              {assignment.assessment?.description || "No description available"}
            </p>
          </div>
          <div className="flex items-center gap-6 shrink-0">
            <div className="text-center min-w-[80px]">
              <div className="text-xs text-gray-400 mb-1">Status</div>
              {getStatusBadge(assignment.status)}
            </div>
            <div className="text-center min-w-[80px]">
              <div className="text-xs text-gray-400 mb-1">Assigned On</div>
              <div className="text-sm text-gray-600">{formatDate(assignment.createdAt)}</div>
            </div>
            {assignment.expiresAt && (
              <div className="text-center min-w-[80px]">
                <div className="text-xs text-gray-400 mb-1">Due Date</div>
                <div className="text-sm text-gray-600">{formatDate(assignment.expiresAt)}</div>
              </div>
            )}
            {getActionButton(assignment)}
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with filter tabs */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">My Assessments</h2>
          <p className="text-gray-500 text-sm mt-1">View and complete your assigned assessments</p>
        </div>
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              statusFilter === "all"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
            data-testid="tab-all-assessments"
          >
            All ({counts.all})
          </button>
          <button
            onClick={() => setStatusFilter("pending")}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              statusFilter === "pending"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
            data-testid="tab-pending-assessments"
          >
            Pending ({counts.pending})
          </button>
          <button
            onClick={() => setStatusFilter("in_progress")}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              statusFilter === "in_progress"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
            data-testid="tab-in-progress-assessments"
          >
            In Progress ({counts.in_progress})
          </button>
          <button
            onClick={() => setStatusFilter("completed")}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              statusFilter === "completed"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
            data-testid="tab-completed-assessments"
          >
            Completed ({counts.completed})
          </button>
        </div>
      </div>

      {/* Assessment list */}
      <div className="space-y-3">
        {/* 360 Assessments */}
        {assessmentAssignments?.data
          ?.filter(filterAssignment)
          .map((assignment) => renderAssessmentRow(assignment, `360-${assignment.id}`))}

        {/* Standard Assessments */}
        {standardAssignments?.data
          ?.filter((a) => a.assessment?.type !== "micro-assessment")
          .filter(filterAssignment)
          .map((assignment) => renderAssessmentRow(assignment, `standard-${assignment.id}`))}

        {/* Learning path assessments */}
        {learningPathAssignments
          .filter(filterAssignment)
          .map((assignment) => renderAssessmentRow(assignment, `lp-${assignment.id}`))}

        {/* Empty state */}
        {counts.all === 0 && (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-100">
            <ClipboardList className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No assessments found</h3>
            <p className="text-gray-500 max-w-md mx-auto">
              You don't have any assessments assigned at the moment. Check back later.
            </p>
          </div>
        )}

        {/* Empty filtered state */}
        {counts.all > 0 && 
          allAssignments.filter(filterAssignment).length === 0 && (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-100">
            <ClipboardList className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No matching assessments</h3>
            <p className="text-gray-500 max-w-md mx-auto">
              No assessments match the selected filter. Try a different filter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AssessmentsPage() {
  return (
    <ModernDashboardLayout initialActiveSection="assessments">
      <AssessmentsList />
    </ModernDashboardLayout>
  );
}

export function AssessmentsList({ coachId }: { coachId?: number }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAllowed = user?.isAdmin || user?.userType === "coach";
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(isAllowed ? "all" : "assigned");
  const [statusFilter, setStatusFilter] = useState("all");
  const [assessmentTypeFilter, setAssessmentTypeFilter] = useState<string>("");
  // Get user's direct 360-degree assessment assignments
  const { data: assessmentAssignments, isLoading: isLoadingAssignments } =
    useQuery<{ success: boolean; data: AssessmentAssignment[] }>({
      queryKey: ["/api/assessments-360/user/assignments"],
      enabled: !!user?.id,
    });

  // Get user's standard assessment assignments
  const { data: standardAssignments, isLoading: isLoadingStandardAssignments } =
    useQuery<{ success: boolean; data: AssessmentAssignment[] }>({
      queryKey: ["/api/assessment-assignments"],
      enabled: !!user?.id,
    });

  // Get learning path components including assessments
  const { data: userComponents, isLoading: isLoadingComponents } = useQuery<{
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
    enabled: !!user?.id,
  });

  // Get all standard assessments (admin only)
  const { data: assessmentsResponse, isLoading: isLoadingAllAssessments } =
    useQuery<{ success: boolean; data: Assessment[] }>({
      queryKey: ["/api/assessments"],
      enabled: isAllowed,
    });

  // Extract assessments data from response and filter out micro assessments for my-assessments page
  const allAssessments = assessmentsResponse?.success
    ? assessmentsResponse.data.filter(
        (assessment) => assessment.type !== "micro-assessment",
      )
    : [];

  // Get all 360 assessments (admin only)
  const { data: all360Assessments, isLoading: isLoading360Assessments } =
    useQuery<{ success: boolean; data: Assessment[] }>({
      queryKey: ["/api/assessments-360"],
      enabled: isAllowed,
    });

  // Add query for skills and learning paths (for admin only)
  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
    enabled: isAllowed,
  });

  const { data: learningPaths } = useQuery<LearningPath[]>({
    queryKey: ["/api/learning-paths"],
    enabled: isAllowed,
  });

  const skillOptions =
    skills?.map((skill) => ({
      value: skill.id.toString(),
      label: skill.name,
    })) || [];

  const learningPathOptions =
    learningPaths?.map((path) => ({
      value: path.id.toString(),
      label: path.title,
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
      duration: undefined,
      passingScore: undefined,
      questions: [],
      isActive: true,
      learningPathIds: [],
      externalLink: "",
    },
  });

  // Update form fields when assessment type changes
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "type") {
        setShowExternalLinkField(value.type === "external");
      }
    });
    return () => subscription.unsubscribe();
  }, [form.watch]);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log("Submitting assessment data:", data);
      return await apiRequest("/api/assessments", {
        method: "POST",
        body: JSON.stringify(data),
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
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    // Ensure numerical fields are properly parsed
    const formattedData = {
      ...data,
      duration: parseInt(data.duration, 10),
      passingScore: parseInt(data.passingScore, 10),
    };
    console.log("Form submitted with data:", formattedData);
    createMutation.mutate(formattedData);
  };

  return (
    <>
      <div className="p-6 w-full min-w-0">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Assessments</h1>
            <p className="text-muted-foreground">
              {isAllowed
                ? "Create or manage learning assessments"
                : "View and complete your assigned assessments"}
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
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Assessment</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4"
                  >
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
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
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
                    {/* <FormField
                      control={form.control}
                      name="duration"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Duration (minutes)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) =>
                                field.onChange(
                                  parseInt(e.target.value, 10) || "",
                                )
                              }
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
                              value={field.value || ""}
                              onChange={(e) =>
                                field.onChange(
                                  parseInt(e.target.value, 10) || "",
                                )
                              }
                            />
                          </FormControl>
                    
                          <FormMessage />
                        </FormItem>
                      )}
                    /> */}
                    <FormField
                      control={form.control}
                      name="skillIds"
                      render={({ field }) => {
                        const selectedSkills =
                          field.value && Array.isArray(field.value)
                            ? field.value
                            : [];
                        return (
                          <FormItem>
                            <FormLabel>Skills</FormLabel>
                            <FormControl>
                              <MultiSelect
                                options={skillOptions}
                                selected={selectedSkills.map((id) => ({
                                  value: String(id),
                                  label:
                                    skillOptions.find(
                                      (opt) => opt.value === String(id),
                                    )?.label || String(id),
                                }))}
                                onChange={(selected) =>
                                  field.onChange(
                                    selected.map((s) => parseInt(s.value)),
                                  )
                                }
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
                        const selectedPaths =
                          field.value && Array.isArray(field.value)
                            ? field.value
                            : [];
                        return (
                          <FormItem>
                            <FormLabel>
                              Link to Learning Paths (optional)
                            </FormLabel>
                            <FormControl>
                              <MultiSelect
                                options={learningPathOptions}
                                selected={selectedPaths.map((id) => ({
                                  value: String(id),
                                  label:
                                    learningPathOptions.find(
                                      (opt) => opt.value === String(id),
                                    )?.label || String(id),
                                }))}
                                onChange={(selected) =>
                                  field.onChange(
                                    selected.map((s) => parseInt(s.value)),
                                  )
                                }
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
                                <Input
                                  {...field}
                                  placeholder="https://example.com/assessment"
                                />
                              </FormControl>
                              <LinkIcon className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        "Create Assessment"
                      )}
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Admin-only tabs */}
        {isAllowed && (
          <Tabs
            defaultValue={isAllowed ? "all" : "assigned"}
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full mb-6"
          >
            <TabsList>
              <TabsTrigger value="all" onClick={() => setActiveTab("all")}>
                All Assessments
              </TabsTrigger>
              <TabsTrigger
                value="assigned"
                onClick={() => setActiveTab("assigned")}
              >
                Assigned Assessments
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        {/* "All Assessments" tab - Admin and coach only */}
        {activeTab === "all" && isAllowed && (
          <div className="mt-6">
            <div className="flex justify-between mb-4">
              <h2 className="text-xl font-semibold">All Assessments</h2>
            </div>
            {isLoadingAllAssessments || isLoading360Assessments ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-8">
                {/* 360-Degree Assessments Section */}
                {all360Assessments?.success &&
                  all360Assessments.data.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-4">
                        <div className="h-3 w-3 bg-blue-500 rounded-full"></div>
                        <h3 className="text-lg font-semibold text-blue-700">
                          360-Degree Assessments
                        </h3>
                        <Badge
                          variant="outline"
                          className="bg-blue-50 text-blue-700 border-blue-200"
                        >
                          Comprehensive Feedback
                        </Badge>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {all360Assessments.data.map((assessment) => (
                          <Card
                            key={`360-${assessment.id}`}
                            className="w-full max-w-full overflow-hidden border-blue-200 bg-gradient-to-br from-blue-50 to-white shadow-sm hover:shadow-md transition-shadow"
                            onClick={() =>
                              navigate(
                                `/assessments/${assessment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                              )
                            }
                          >
                            <CardHeader className="px-4 py-3">
                              <div className="flex items-center justify-between">
                                <CardTitle className="truncate text-blue-900">
                                  {assessment.title}
                                </CardTitle>
                                <Badge className="shrink-0 bg-blue-100 text-blue-800 hover:bg-blue-100 flex items-center">
                                  <Target className="h-3 w-3 mr-1" />
                                  360°
                                </Badge>
                              </div>
                              <CardDescription className="line-clamp-2">
                                {assessment.description ||
                                  "No description available"}
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 px-4 py-2">
                              <div className="space-y-2">
                                <div className="flex justify-between">
                                  <span className="text-sm font-medium truncate">
                                    Type
                                  </span>
                                  <span className="text-sm truncate">
                                    360-Degree Assessment
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-sm font-medium truncate">
                                    Feedback Source
                                  </span>
                                  <span className="text-sm truncate">
                                    Multi-perspective
                                  </span>
                                </div>
                              </div>
                            </CardContent>
                            <CardFooter className="px-4 py-3">
                              <Button
                                variant="outline"
                                className="w-full truncate border-blue-200 text-blue-700 hover:bg-blue-50"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(
                                    `/assessments/${assessment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                                  );
                                }}
                              >
                                <Target className="h-4 w-4 mr-2" />
                                View 360° Assessment
                              </Button>
                            </CardFooter>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                {/* External Assessments Section */}
                {allAssessments.filter(
                  (assessment) => assessment.type === "external",
                ).length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <div className="h-3 w-3 bg-green-500 rounded-full"></div>
                      <h3 className="text-lg font-semibold text-green-700">
                        External Assessments
                      </h3>
                      <Badge
                        variant="outline"
                        className="bg-green-50 text-green-700 border-green-200"
                      >
                        Third-party Platforms
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {allAssessments
                        .filter((assessment) => assessment.type === "external")
                        .map((assessment) => (
                          <Card
                            key={`external-${assessment.id}`}
                            className="w-full max-w-full overflow-hidden border-green-200 bg-gradient-to-br from-green-50 to-white shadow-sm hover:shadow-md transition-shadow"
                            onClick={() => {
                              if (assessment.externalLink) {
                                window.open(assessment.externalLink, "_blank");
                              } else {
                                navigate(
                                  `/assessments/${assessment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                                );
                              }
                            }}
                          >
                            <CardHeader className="px-4 py-3">
                              <div className="flex items-center justify-between">
                                <CardTitle className="truncate text-green-900">
                                  {assessment.title}
                                </CardTitle>
                                <Badge className="shrink-0 bg-green-100 text-green-800 hover:bg-green-100 flex items-center">
                                  <ExternalLink className="h-3 w-3 mr-1" />
                                  External
                                </Badge>
                              </div>
                              <CardDescription className="line-clamp-2">
                                {assessment.description ||
                                  "No description available"}
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 px-4 py-2">
                              <div className="space-y-2">
                                <div className="flex justify-between">
                                  <span className="text-sm font-medium truncate">
                                    Platform
                                  </span>
                                  <span className="text-sm truncate">
                                    External Service
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-sm font-medium truncate">
                                    Access
                                  </span>
                                  <span className="text-sm truncate">
                                    Direct Link
                                  </span>
                                </div>
                              </div>
                            </CardContent>
                            <CardFooter className="px-4 py-3">
                              <Button
                                variant="outline"
                                className="w-full truncate border-green-200 text-green-700 hover:bg-green-50"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (assessment.externalLink) {
                                    window.open(
                                      assessment.externalLink,
                                      "_blank",
                                    );
                                  } else {
                                    navigate(
                                      `/assessments/${assessment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                                    );
                                  }
                                }}
                              >
                                <ExternalLink className="h-4 w-4 mr-2" />
                                Open External Assessment
                              </Button>
                            </CardFooter>
                          </Card>
                        ))}
                    </div>
                  </div>
                )}

                {/* Micro Assessments Section */}
                {assessmentsResponse?.success &&
                  assessmentsResponse.data.filter(
                    (assessment) => assessment.type === "micro-assessment",
                  ).length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-4">
                        <div className="h-3 w-3 bg-purple-500 rounded-full"></div>
                        <h3 className="text-lg font-semibold text-purple-700">
                          Micro Assessments
                        </h3>
                        <Badge
                          variant="outline"
                          className="bg-purple-50 text-purple-700 border-purple-200"
                        >
                          Quick Skill Checks
                        </Badge>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {assessmentsResponse.data
                          .filter((assessment) => assessment.type === "micro-assessment")
                          .map((assessment) => (
                            <Card
                              key={`micro-${assessment.id}`}
                              className="w-full max-w-full overflow-hidden border-purple-200 bg-gradient-to-br from-purple-50 to-white shadow-sm hover:shadow-md transition-shadow"
                              onClick={() =>
                                navigate(
                                  `/assessments/${assessment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                                )
                              }
                            >
                              <CardHeader className="px-4 py-3">
                                <div className="flex items-center justify-between">
                                  <CardTitle className="truncate text-purple-900">
                                    {assessment.title}
                                  </CardTitle>
                                  <Badge className="shrink-0 bg-purple-100 text-purple-800 hover:bg-purple-100 flex items-center">
                                    <Zap className="h-3 w-3 mr-1" />
                                    Micro
                                  </Badge>
                                </div>
                                <CardDescription className="line-clamp-2">
                                  {assessment.description ||
                                    "No description available"}
                                </CardDescription>
                              </CardHeader>
                              <CardContent className="flex-1 px-4 py-2">
                                <div className="space-y-2">
                                  <div className="flex justify-between">
                                    <span className="text-sm font-medium truncate">
                                      Type
                                    </span>
                                    <span className="text-sm truncate">
                                      Quick Assessment
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-sm font-medium truncate">
                                      Format
                                    </span>
                                    <span className="text-sm truncate">
                                      AI-Powered
                                    </span>
                                  </div>
                                </div>
                              </CardContent>
                              <CardFooter className="px-4 py-3">
                                <Button
                                  variant="outline"
                                  className="w-full truncate border-purple-200 text-purple-700 hover:bg-purple-50"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(
                                      `/assessments/${assessment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                                    );
                                  }}
                                >
                                  <Zap className="h-4 w-4 mr-2" />
                                  View Micro Assessment
                                </Button>
                              </CardFooter>
                            </Card>
                          ))}
                      </div>
                    </div>
                  )}

                {/* Other Standard Assessments Section - Admin only, hidden from coaches */}
                {user?.isAdmin && allAssessments.filter(
                  (assessment) =>
                    assessment.type !== "external" &&
                    assessment.type !== "micro-assessment",
                ).length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <div className="h-3 w-3 bg-gray-500 rounded-full"></div>
                      <h3 className="text-lg font-semibold text-gray-700">
                        Standard Assessments
                      </h3>
                      <Badge
                        variant="outline"
                        className="bg-gray-50 text-gray-700 border-gray-200"
                      >
                        Platform Assessments
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {allAssessments
                        .filter(
                          (assessment) =>
                            assessment.type !== "external" &&
                            assessment.type !== "micro-assessment",
                        )
                        .map((assessment) => (
                          <Card
                            key={`standard-${assessment.id}`}
                            className="w-full max-w-full overflow-hidden border-gray-200 bg-gradient-to-br from-gray-50 to-white shadow-sm hover:shadow-md transition-shadow"
                            onClick={() =>
                              navigate(
                                `/assessments/${assessment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                              )
                            }
                          >
                            <CardHeader className="px-4 py-3">
                              <div className="flex items-center justify-between">
                                <CardTitle className="truncate text-gray-900">
                                  {assessment.title}
                                </CardTitle>
                                <Badge className="shrink-0 bg-gray-100 text-gray-800 hover:bg-gray-100 flex items-center">
                                  <ClipboardList className="h-3 w-3 mr-1" />
                                  {assessment.type}
                                </Badge>
                              </div>
                              <CardDescription className="line-clamp-2">
                                {assessment.description ||
                                  "No description available"}
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 px-4 py-2">
                              <div className="space-y-2">
                                <div className="flex justify-between">
                                  <span className="text-sm font-medium truncate">
                                    Type
                                  </span>
                                  <span className="text-sm truncate">
                                    {assessment.type}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-sm font-medium truncate">
                                    Questions
                                  </span>
                                  <span className="text-sm truncate">
                                    {assessment.questionCount || "N/A"}
                                  </span>
                                </div>
                              </div>
                            </CardContent>
                            <CardFooter className="px-4 py-3">
                              <Button
                                variant="outline"
                                className="w-full truncate border-gray-200 text-gray-700 hover:bg-gray-50"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(
                                    `/assessments/${assessment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                                  );
                                }}
                              >
                                <ClipboardList className="h-4 w-4 mr-2" />
                                View Assessment Details
                              </Button>
                            </CardFooter>
                          </Card>
                        ))}
                    </div>
                  </div>
                )}

                {/* No assessments message */}
                {(!all360Assessments?.success ||
                  all360Assessments.data.length === 0) &&
                  allAssessments.filter(a => a.type === "external" || a.type === "micro-assessment").length === 0 && (
                    <div className="text-center py-12">
                      <ClipboardList className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        No assessments available
                      </h3>
                      <p className="text-gray-500 max-w-md mx-auto">
                        There are no 360-degree, external, or micro assessments available at the moment. Contact your administrator.
                      </p>
                    </div>
                  )}
              </div>
            )}
          </div>
        )}
        {activeTab === "assigned" && isAllowed && (
          <AssessmentsAssignedToCoachees />
        )}
        {/* "Assigned Assessments" tab - Available to all users */}
        {activeTab === "assigned" && !isAllowed && (
          <MyAssessmentsSection
            assessmentAssignments={assessmentAssignments}
            standardAssignments={standardAssignments}
            userComponents={userComponents}
            isLoading={isLoadingAssignments || isLoadingStandardAssignments || isLoadingComponents}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            navigate={navigate}
            coachId={coachId}
          />
        )}
        {/* Legacy grid layout - hidden */}
        {activeTab === "assigned_legacy" && !isAllowed && (
          <div className="mt-6">
            <div className="flex justify-between mb-4">
              <Select
                value={assessmentTypeFilter}
                onValueChange={setAssessmentTypeFilter}
                className="capitalize"
              >
                <SelectTrigger className="w-[220px]">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent className="capitalize">
                  <SelectItem value="all">All</SelectItem>
                  {ASSESSMENT_TYPES.map((type) => (
                    <SelectItem key={type} value={type} className="capitalize">
                      {type.replace("-", " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Tabs
                defaultValue="all"
                className="w-auto"
                onValueChange={setStatusFilter}
              >
                <TabsList>
                  <TabsTrigger
                    value="all"
                    onClick={() => setStatusFilter("all")}
                  >
                    All
                  </TabsTrigger>
                  <TabsTrigger
                    value="not_started"
                    onClick={() => setStatusFilter("not_started")}
                  >
                    Not Started
                  </TabsTrigger>
                  <TabsTrigger
                    value="in_progress"
                    onClick={() => setStatusFilter("in_progress")}
                  >
                    In Progress
                  </TabsTrigger>
                  <TabsTrigger
                    value="completed"
                    onClick={() => setStatusFilter("completed")}
                  >
                    Completed
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {isLoadingAssignments ||
            isLoadingStandardAssignments ||
            isLoadingComponents ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full min-w-0">
                {/* 360-degree assessment assignments - filtered by status */}
                {assessmentAssignments?.data &&
                  assessmentAssignments.data
                    .filter((assignment) => {
                      console.log(
                        "assessmentTypeFilter",
                        assessmentTypeFilter,
                        assignment?.assessment?.type,
                      );
                      if (
                        assessmentTypeFilter &&
                        assessmentTypeFilter !== "all"
                      ) {
                        if (
                          assignment?.assessment?.type !== assessmentTypeFilter
                        )
                          return false;
                      }
                      if (statusFilter === "all") return true;
                      if (statusFilter === "not_started")
                        return assignment.status === "pending";
                      if (statusFilter === "in_progress")
                        return assignment.status === "in_progress";
                      if (statusFilter === "completed")
                        return assignment.status === "completed";
                      return true;
                    })
                    .map((assignment) => (
                      <Card
                        key={`360-${assignment.id}`}
                        className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-blue-50"
                        onClick={() => {
                          if (
                            !(
                              assignment.assessment?.type === "external" &&
                              assignment.assessment?.externalLink
                            )
                          ) {
                            navigate(
                              `/assessment-assignments/${assignment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                            );
                          }
                        }}
                      >
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle>
                              {assignment.assessment?.title ||
                                "Untitled Assessment"}
                            </CardTitle>
                            <div className="flex space-x-2">
                              {assignment.assessment?.type !== "external" && (
                                <Badge className="bg-blue-50 text-blue-600 hover:bg-blue-50 border border-blue-200">
                                  360°
                                </Badge>
                              )}
                              {assignment.assessment?.type === "external" && (
                                <Badge className="bg-green-100 text-green-800 hover:bg-green-100 flex items-center">
                                  <ExternalLink className="h-3 w-3 mr-1" />
                                  External
                                </Badge>
                              )}
                            </div>
                          </div>
                          <CardDescription>
                            {assignment.assessment?.description ||
                              "No description available"}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1">
                          <div className="space-y-4">
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">Status</div>
                              <div>{getStatusBadge(assignment.status)}</div>
                            </div>
                            {assignment.expiresAt && (
                              <div className="flex flex-col gap-2">
                                <div className="text-sm font-medium">
                                  Due Date
                                </div>
                                <div className="text-sm">
                                  {formatDate(assignment.expiresAt)}
                                </div>
                              </div>
                            )}
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">
                                Assigned On
                              </div>
                              <div className="text-sm">
                                {formatDate(assignment.createdAt)}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                        <CardFooter>
                          <AssessmentButton assignment={assignment} />
                        </CardFooter>
                      </Card>
                    ))}

                {/* Standard assessment assignments - filtered by status and excluding micro-assessments */}
                {standardAssignments?.data &&
                  standardAssignments.data
                    .filter(
                      (assignment) =>
                        assignment.assessment?.type !== "micro-assessment",
                    )
                    .filter((assignment) => {
                      if (
                        assessmentTypeFilter &&
                        assessmentTypeFilter !== "all"
                      ) {
                        if (
                          assignment?.assessment?.type !== assessmentTypeFilter
                        )
                          return false;
                      }
                      if (statusFilter === "all") return true;
                      if (statusFilter === "not_started")
                        return assignment.status === "pending";
                      if (statusFilter === "in_progress")
                        return assignment.status === "in_progress";
                      if (statusFilter === "completed")
                        return assignment.status === "completed";
                      return true;
                    })
                    .map((assignment) => (
                      <Card
                        key={`standard-${assignment.id}`}
                        className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-blue-50"
                        onClick={() => {
                          // Only navigate if not external, otherwise let the button handle it
                          if (
                            !(
                              assignment.assessment?.type === "external" &&
                              assignment.assessment?.externalLink
                            )
                          ) {
                            navigate(
                              `/assessment-assignments/${assignment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                            );
                          }
                        }}
                      >
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle>
                              {assignment.assessment?.title ||
                                "Untitled Assessment"}
                            </CardTitle>
                            {assignment.assessment?.type === "external" && (
                              <Badge className="bg-green-100 text-green-800 hover:bg-green-100 flex items-center">
                                <ExternalLink className="h-3 w-3 mr-1" />
                                External
                              </Badge>
                            )}
                          </div>
                          <CardDescription>
                            {assignment.assessment?.description ||
                              "No description available"}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1">
                          <div className="space-y-4">
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">Status</div>
                              <div>{getStatusBadge(assignment.status)}</div>
                            </div>
                            {assignment.expiresAt && (
                              <div className="flex flex-col gap-2">
                                <div className="text-sm font-medium">
                                  Due Date
                                </div>
                                <div className="text-sm">
                                  {formatDate(assignment.expiresAt)}
                                </div>
                              </div>
                            )}
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">
                                Assigned On
                              </div>
                              <div className="text-sm">
                                {formatDate(assignment.createdAt)}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                        <CardFooter>
                          <AssessmentButton assignment={assignment} />
                        </CardFooter>
                      </Card>
                    ))}

                {/* Assessments from learning paths - for learning path components we can't filter by status
                    since they don't have a status field in the same way as the assignments, so we show them
                    regardless of the status filter */}
                {userComponents?.assessments &&
                  userComponents.assessments.map((assessment) => {
                    // Create a pseudo-assignment object with the minimal required fields for AssessmentButton
                    const pseudoAssignment = {
                      id: assessment.id,
                      status: "pending", // Default to pending since we don't have a real status
                      assessment: {
                        id: assessment.id,
                        title: assessment.title,
                        type: assessment.type,
                        // externalLink will be undefined if not external, which is fine
                      },
                    };

                    return (
                      <Card
                        key={`path-assessment-${assessment.id}`}
                        className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-blue-50"
                        onClick={() => {
                          // Only navigate if not external, otherwise let the button handle it
                          if (
                            !(
                              assessment.type === "external" &&
                              pseudoAssignment.assessment?.externalLink
                            )
                          ) {
                            navigate(
                              `/assessment-details/${assessment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                            );
                          }
                        }}
                      >
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle>{assessment.title}</CardTitle>
                            <div className="flex space-x-2">
                              <Badge
                                variant="outline"
                                className="border-yellow-200 bg-yellow-50 text-yellow-700"
                              >
                                Path
                              </Badge>
                              {assessment.type === "external" && (
                                <Badge className="bg-green-100 text-green-800 hover:bg-green-100 flex items-center">
                                  <ExternalLink className="h-3 w-3 mr-1" />
                                  External
                                </Badge>
                              )}
                            </div>
                          </div>
                          <CardDescription>
                            {assessment.description ||
                              "No description available"}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1">
                          <div className="space-y-4">
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">
                                Part of Learning Path
                              </div>
                              <Badge variant="outline" className="w-fit">
                                Assigned
                              </Badge>
                            </div>
                          </div>
                        </CardContent>
                        <CardFooter>
                          <Button
                            variant="default"
                            className="w-full bg-green-600 hover:bg-green-700"
                            onClick={(e) => {
                              e.stopPropagation();

                              if (
                                assessment.type === "external" &&
                                pseudoAssignment.assessment?.externalLink
                              ) {
                                window.open(
                                  pseudoAssignment.assessment.externalLink,
                                  "_blank",
                                );
                              } else {
                                navigate(
                                  `/assessment-details/${assessment.id}${coachId ? "?tab=assessments&cid=" + coachId : ""}`,
                                );
                              }
                            }}
                          >
                            {assessment.type === "external" ? (
                              <>
                                <ExternalLink className="h-4 w-4 mr-2" />
                                View External Assessment
                              </>
                            ) : (
                              "View Assessment"
                            )}
                          </Button>
                        </CardFooter>
                      </Card>
                    );
                  })}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
