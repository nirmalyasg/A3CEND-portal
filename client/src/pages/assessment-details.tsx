import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Assessment,
  type Skill,
  type LearningPath,
  insertAssessmentSchema,
} from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Loader2,
  ArrowLeft,
  ClipboardList,
  Clock,
  Target,
  Edit,
  Lightbulb,
  Users,
  UserPlus,
  FileDown,
  BarChart,
  Send,
  FileUp,
  ExternalLink,
  BookOpen,
  Home,
  Mail,
  Briefcase,
  Settings,
  CreditCard,
  FileText,
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import AssignAssessmentForm from "@/components/assessments/AssignAssessmentForm";
import CSVImportForm from "@/components/assessments/CSVImportForm";
import LikertScaleQuestionnaire from "@/components/assessments/LikertScaleQuestionnaire";
import ExternalAssessmentRedirect from "@/components/assessments/ExternalAssessmentRedirect";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { z } from "zod";
import React from "react";
import { AssessmentInsightsCard } from "@/components/assessment-insights";

import { createCoachNavSections } from "@/pages/coach-dashboard-updated";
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

// Define the question type
interface Question {
  id: number;
  question: string;
  type: "multiple-choice" | "open-ended" | "true-false" | "likert-scale";
  options?: string[];
  correctAnswer?: string | number;
  points: number;
  category?: string;
  competency?: string;
}

// Define form schema
const assessmentFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string(),
  type: z.enum(ASSESSMENT_TYPES),
  duration: z.number().positive(),
  passingScore: z.number().min(0).max(100),
  questions: z.array(z.any()).optional().default([]),
  skillIds: z.array(z.number()).default([]),
  learningPathIds: z.array(z.number()).default([]),
  isActive: z.boolean().default(true),
  maxRespondents: z.number().positive().optional().default(5),
  responseDeadline: z.date().nullable().optional(),
  externalLink: z.string().optional().default(""),
});

type AssessmentFormValues = z.infer<typeof assessmentFormSchema>;

export default function AssessmentDetailsPage() {
  const navigate = useNavigate();
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const isAllowed = user?.isAdmin || user?.userType === "coach";
  const isCoach = user?.userType === "coach";
  const isCoachingCompany = user?.userType === "coaching_company";

  // Create full navigation for coaching companies
  const createCoachingCompanyNav = () => [
    {
      id: "overview",
      label: "Company Dashboard",
      icon: Home,
      items: [
        {
          to: "/coaching-company/dashboard?tab=overview",
          onClick: () => navigate("/coaching-company/dashboard?tab=overview"),
          label: "Company Overview",
          icon: Home,
          active: false,
        },
      ],
    },
    {
      id: "coaches",
      label: "Coach Management",
      icon: Users,
      items: [
        {
          to: "/coaching-company/dashboard?tab=coaches",
          onClick: () => navigate("/coaching-company/dashboard?tab=coaches"),
          label: "My Coaches",
          icon: Users,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=invitations",
          onClick: () =>
            navigate("/coaching-company/dashboard?tab=invitations"),
          label: "Invitations",
          icon: Mail,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=coachees",
          onClick: () => navigate("/coaching-company/dashboard?tab=coachees"),
          label: "My Coachees",
          icon: UserPlus,
          active: false,
        },
      ],
    },
    {
      id: "engagements",
      label: "Business Center",
      icon: Briefcase,
      items: [
        {
          to: "/coaching-company/dashboard?tab=engagements",
          onClick: () =>
            navigate("/coaching-company/dashboard?tab=engagements"),
          label: "Engagements",
          icon: Briefcase,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=clients",
          onClick: () => navigate("/coaching-company/dashboard?tab=clients"),
          label: "Clients",
          icon: Users,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=invoices",
          onClick: () => navigate("/coaching-company/dashboard?tab=invoices"),
          label: "Invoices",
          icon: Settings,
          active: false,
        },
      ],
    },
    {
      id: "financial",
      label: "Financial Management",
      icon: CreditCard,
      items: [
        {
          to: "/coaching-company/dashboard?tab=payment-gateways",
          label: "Payments",
          icon: CreditCard,
        },
        {
          to: "/coaching-company/dashboard?tab=invoices",
          label: "Invoices",
          icon: FileText,
        },
      ],
    },
    {
      id: "learning",
      label: "Learning Management",
      icon: BookOpen,
      active: true,
      items: [
        {
          to: "/coaching-company/dashboard?tab=learning-paths",
          onClick: () =>
            navigate("/coaching-company/dashboard?tab=learning-paths"),
          label: "Learning Paths",
          icon: BookOpen,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=content",
          onClick: () => navigate("/coaching-company/dashboard?tab=content"),
          label: "Content Library",
          icon: BookOpen,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=assessments",
          onClick: () =>
            navigate("/coaching-company/dashboard?tab=assessments"),
          label: "Assessments",
          icon: ClipboardList,
          active: true,
        },
      ],
    },
  ];

  const handleTabChange = (tab: string) => {
    navigate(`/coach-dashboard?tab=${tab}`);
  };

  const navSections = isCoach
    ? createCoachNavSections("assessments", handleTabChange)
    : isCoachingCompany
      ? createCoachingCompanyNav()
      : undefined;

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [csvImportDialogOpen, setCsvImportDialogOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [showAllQuestions, setShowAllQuestions] = useState(false);
  const assessmentId = params.id ? parseInt(params.id) : NaN;
  const [is360Assessment, setIs360Assessment] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const assignmentId = searchParams.get("assignmentId")
    ? parseInt(searchParams.get("assignmentId")!)
    : null;

  // First try to fetch standard assessment
  const {
    data: standardAssessmentResponse,
    isLoading: isLoadingStandard,
    isError: isErrorStandard,
  } = useQuery<{ success: boolean; data: Assessment }>({
    queryKey: [`/api/assessments/${assessmentId}`],
    enabled: !isNaN(assessmentId),
    retry: 1,
    onSuccess: (response) => {
      if (!response || !response.success || !response.data) {
        console.log(
          "Standard assessment not found, will try 360 assessment endpoint",
        );
        setIs360Assessment(true);
      }
    },
    onError: () => {
      console.log(
        "Error fetching standard assessment, will try 360 assessment endpoint",
      );
      setIs360Assessment(true);
    },
  });

  // Extract the actual assessment data from the response
  const standardAssessment = standardAssessmentResponse?.success
    ? standardAssessmentResponse.data
    : undefined;

  // If standard assessment not found, try 360 assessment
  const { data: assessment360Response, isLoading: isLoading360 } = useQuery({
    queryKey: [`/api/assessments-360/${assessmentId}`],
    enabled: !isNaN(assessmentId) && is360Assessment,
  });

  // Explicitly type the assessment360Response
  type AssessmentResponse = {
    success: boolean;
    data: any;
    error?: string;
  };

  // Combine data from both queries
  const assessment = is360Assessment
    ? (assessment360Response as AssessmentResponse)?.success
      ? (assessment360Response as AssessmentResponse).data
      : undefined
    : standardAssessment;
  const isLoading = is360Assessment ? isLoading360 : isLoadingStandard;

  // Update skills query to use the framework endpoint
  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/skill-framework/skills"],
    enabled: !!assessment?.skillIds,
  });

  // Query learning paths
  const { data: learningPaths } = useQuery<LearningPath[]>({
    queryKey: ["/api/learning-paths"],
    // Always load learning paths for selection
    enabled: true,
  });

  // Map assessment skills using the framework data
  const assessmentSkills =
    skills?.filter((skill) => assessment?.skillIds?.includes(skill.id)) || [];

  // Map assessment learning paths
  const assessmentLearningPaths =
    learningPaths?.filter((path) =>
      assessment?.learningPathIds?.includes(path.id),
    ) || [];

  // Debug assessment questions - handle both array and JSON object formats
  React.useEffect(() => {
    if (assessment?.questions) {
      // Handle micro assessment questions (JSON object with nested questions array)
      if (
        assessment.questions.questions &&
        Array.isArray(assessment.questions.questions)
      ) {
        console.log(
          `Assessment has ${assessment.questions.questions.length} questions`,
        );
        console.log(
          "First few questions:",
          assessment.questions.questions.slice(0, 3),
        );
      }
      // Handle regular assessment questions (direct array)
      else if (Array.isArray(assessment.questions)) {
        console.log(`Assessment has ${assessment.questions.length} questions`);
        console.log("First few questions:", assessment.questions.slice(0, 3));
      } else {
        console.log("Questions format:", typeof assessment.questions);
        console.log("Questions data:", assessment.questions);
      }
    }
  }, [assessment]);

  // Check for external assessment and redirect if needed
  const [redirectToExternal, setRedirectToExternal] = useState(false);

  // Add more logging
  React.useEffect(() => {
    console.log("Assessment data:", assessment);
    console.log("Assignment ID:", assignmentId);

    if (assessment) {
      console.log("Assessment type:", assessment.type);
      console.log("External link:", assessment.externalLink);
    }

    if (
      assessment &&
      assessment.type === "external" &&
      assessment.externalLink
    ) {
      // If we have an assignmentId, we can use the ExternalAssessmentRedirect component
      if (assignmentId) {
        // Instead of rendering the details page, redirect to external assessment
        console.log(
          `Detected external assessment with assignmentId ${assignmentId}, preparing redirect...`,
        );
        setRedirectToExternal(true);
      }
    }
  }, [assessment, assignmentId]);

  const form = useForm<AssessmentFormValues>({
    resolver: zodResolver(assessmentFormSchema),
    defaultValues: {
      title: "",
      description: "",
      type: "micro-assessment" as (typeof ASSESSMENT_TYPES)[number],
      duration: undefined,
      passingScore: undefined,
      questions: [],
      skillIds: [],
      learningPathIds: [],
      isActive: true,
      maxRespondents: 5,
      responseDeadline: null,
      externalLink: "",
    },
  });

  // Update the form when assessment data is loaded
  React.useEffect(() => {
    if (assessment) {
      // Need to build a clean form object that matches expected types
      const formData: AssessmentFormValues = {
        title: assessment.title,
        description: assessment.description,
        type: assessment.type as (typeof ASSESSMENT_TYPES)[number],
        duration: assessment.duration !== null ? assessment.duration : 60,
        passingScore: assessment.passingScore,
        questions: (() => {
          // Handle micro assessment questions (JSON object with nested questions array)
          if (
            assessment.questions?.questions &&
            Array.isArray(assessment.questions.questions)
          ) {
            return [...assessment.questions.questions];
          }
          // Handle regular assessment questions (direct array)
          else if (Array.isArray(assessment.questions)) {
            return [...assessment.questions];
          }
          // Default empty array
          return [];
        })(),
        skillIds: assessment.skillIds ? [...assessment.skillIds] : [],
        learningPathIds: assessment.learningPathIds
          ? [...assessment.learningPathIds]
          : [],
        isActive: assessment.isActive,
        maxRespondents: assessment.maxRespondents || 5,
        responseDeadline: assessment.responseDeadline || null,
        externalLink: assessment.externalLink || "",
      };
      form.reset(formData);
    }
  }, [assessment, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: AssessmentFormValues) => {
      const endpoint = is360Assessment
        ? `/api/assessments-360/${assessmentId}`
        : `/api/assessments/${assessmentId}`;

      return apiRequest(endpoint, {
        method: "PATCH",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      // Invalidate both regular and 360 assessment endpoints
      queryClient.invalidateQueries({
        queryKey: [`/api/assessments/${assessmentId}`],
      });
      queryClient.invalidateQueries({
        queryKey: [`/api/assessments-360/${assessmentId}`],
      });
      setEditDialogOpen(false);
      toast({ title: "Assessment updated successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update assessment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Mutation to handle importing questions and metadata from CSV
  const importQuestionsMutation = useMutation({
    mutationFn: async (data: {
      questions: any[];
      learningPathIds?: number[];
      title?: string;
      description?: string;
      maxRespondents?: number;
      responseDeadline?: string;
    }) => {
      // Parse responseDeadline properly
      let parsedDeadline = null;
      if (data.responseDeadline) {
        try {
          parsedDeadline = new Date(data.responseDeadline).toISOString();
        } catch (error) {
          console.error("Error parsing date:", error);
        }
      }

      const endpoint = is360Assessment
        ? `/api/assessments-360/${assessmentId}`
        : `/api/assessments/${assessmentId}`;

      return apiRequest(endpoint, {
        method: "PATCH",
        body: JSON.stringify({
          questions: data.questions,
          ...(data.learningPathIds && {
            learningPathIds: data.learningPathIds,
          }),
          ...(data.title && { title: data.title }),
          ...(data.description && { description: data.description }),
          ...(data.maxRespondents && { maxRespondents: data.maxRespondents }),
          ...(parsedDeadline && { responseDeadline: parsedDeadline }),
        }),
      });
    },
    onSuccess: () => {
      // Invalidate both regular and 360 assessment endpoints
      queryClient.invalidateQueries({
        queryKey: [`/api/assessments/${assessmentId}`],
      });
      queryClient.invalidateQueries({
        queryKey: [`/api/assessments-360/${assessmentId}`],
      });
      setCsvImportDialogOpen(false);
      setIsImporting(false);
      toast({
        title: "Questions imported successfully",
        description:
          "The assessment has been updated with the imported questions.",
      });
    },
    onError: (error: Error) => {
      setIsImporting(false);
      toast({
        title: "Failed to import questions",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCsvDataImport = (data: any) => {
    setIsImporting(true);
    const payload = {
        questions: data.questions,
        learningPathIds: data.learningPathIds,
        // Also update other metadata if provided by the CSV import form
        title: data.title,
        description: data.description,
        maxRespondents: data.maxRespondents,
        responseDeadline: data.responseDeadline,
      }
      console.log("Payload:", payload);
    importQuestionsMutation.mutate(payload);
  };

  const onSubmit = (data: AssessmentFormValues) => {
    updateMutation.mutate(data);
  };

  // Setup mutation to update assignment status to "in_progress" before external redirect
  const updateAssignmentStatusMutation = useMutation({
    mutationFn: async (assignmentId: number) => {
      return apiRequest(`/api/assessment-assignments/${assignmentId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "in_progress",
        }),
      });
    },
    onSuccess: (data, assignmentId) => {
      console.log(
        `Successfully updated assignment ${assignmentId} status to 'in_progress'`,
      );
      queryClient.invalidateQueries({
        queryKey: ["/api/assessment-assignments"],
      });

      // After status is updated, use the centralized external assessment redirect
      if (assessment?.type === "external") {
        // Use our centralized redirection mechanism
        navigate(`/external-assessment/${assignmentId}`);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update assessment status",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <ModernDashboardLayout
        navSections={navSections}
        initialActiveSection={isCoachingCompany ? "learning" : undefined}
      >
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!assessment) {
    return (
      <ModernDashboardLayout
        navSections={navSections}
        initialActiveSection={isCoachingCompany ? "learning" : undefined}
      >
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/assessments?tab=assessments")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Assessments
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Assessment not found</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

   // If we're redirecting to an external assessment, use our centralized redirect approach
  if (redirectToExternal && assessment?.type === "external" && assignmentId) {
    // Use our centralized external assessment redirect
    React.useEffect(() => {
      console.log(
        "Redirecting to external assessment via central redirect component",
      );
      navigate(`/external-assessment/${assignmentId}`);
    }, [assignmentId, navigate]);

    return (
      <ModernDashboardLayout
        navSections={navSections}
        initialActiveSection={isCoachingCompany ? "learning" : undefined}
      >
        <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
          <Card className="w-full max-w-lg p-6">
            <CardHeader className="text-center">
              <CardTitle>Redirecting to External Assessment</CardTitle>
              <CardDescription>
                Please wait while we redirect you to {assessment.title}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center space-y-4">
              <LoadingSpinner size="lg" />
              <p className="text-muted-foreground text-center">
                You'll be taken to the external assessment platform in a moment.
              </p>
            </CardContent>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout
      navSections={navSections}
      initialActiveSection={isCoachingCompany ? "learning" : undefined}
    >
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <Button
            variant="ghost"
            onClick={() => {
              // navigate("/assessments?tab=assessments")
              navigate(-1);
            }}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Assessments
          </Button>

          {user?.isAdmin && (
            <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Assessment
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-scroll">
                <DialogHeader>
                  <DialogTitle>Edit Assessment</DialogTitle>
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
                          <FormLabel>Type</FormLabel>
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
                    {/* <div className="grid grid-cols-2 gap-4">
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
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value))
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
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value))
                                }
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div> */}

                    {form.watch("type") === "external" && (
                      <FormField
                        control={form.control}
                        name="externalLink"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>External Assessment Link</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder="https://example.com/assessment"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    <FormField
                      control={form.control}
                      name="maxRespondents"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Maximum Respondents (for 360° assessments)
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              {...field}
                              onChange={(e) =>
                                field.onChange(parseInt(e.target.value))
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="responseDeadline"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Response Deadline (Optional)</FormLabel>
                          <FormControl>
                            <Input
                              type="date"
                              {...field}
                              value={
                                field.value
                                  ? new Date(field.value)
                                      .toISOString()
                                      .split("T")[0]
                                  : ""
                              }
                              onChange={(e) => {
                                const date = e.target.value
                                  ? new Date(e.target.value)
                                  : null;
                                field.onChange(date);
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Learning Path Selection */}
                    <div>
                      <FormLabel className="block mb-2">
                        Learning Paths
                      </FormLabel>
                      <div className="border rounded-md p-4 space-y-4">
                        <p className="text-sm text-muted-foreground mb-2">
                          Associate this assessment with learning paths:
                        </p>

                        {learningPaths && learningPaths.length > 0 ? (
                          <div className="space-y-2 max-h-60 overflow-y-auto">
                            {learningPaths.map((path) => (
                              <div
                                key={path.id}
                                className="flex items-center space-x-2"
                              >
                                <input
                                  type="checkbox"
                                  id={`path-${path.id}`}
                                  checked={form
                                    .watch("learningPathIds")
                                    ?.includes(path.id)}
                                  onChange={(e) => {
                                    const currentPaths =
                                      form.watch("learningPathIds") || [];
                                    if (e.target.checked) {
                                      form.setValue("learningPathIds", [
                                        ...currentPaths,
                                        path.id,
                                      ]);
                                    } else {
                                      form.setValue(
                                        "learningPathIds",
                                        currentPaths.filter(
                                          (id) => id !== path.id,
                                        ),
                                      );
                                    }
                                  }}
                                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                />
                                <label
                                  htmlFor={`path-${path.id}`}
                                  className="text-sm font-medium"
                                >
                                  {path.title}
                                </label>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm italic text-muted-foreground">
                            No learning paths available
                          </p>
                        )}
                      </div>
                    </div>

                    <Button type="submit" disabled={updateMutation.isPending}>
                      {updateMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Update Assessment
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">{assessment.title}</h1>
            <p className="text-muted-foreground mt-2">
              {assessment.description}
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <ClipboardList className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Type</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {assessment.type.charAt(0).toUpperCase() +
                    assessment.type.slice(1)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Clock className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Duration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {assessment.duration} minutes
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Target className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">
                  Passing Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {assessment.passingScore}%
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Show 360 Assessment Insights Card if this is a 360 assessment */}
          {is360Assessment && (
            <div className="mb-6">
              <AssessmentInsightsCard assessmentId={assessmentId} />
            </div>
          )}

          {assessmentSkills.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <Lightbulb className="mr-2 h-5 w-5" />
                  <CardTitle>Required Skills</CardTitle>
                </div>
                <CardDescription>
                  Skills being evaluated in this assessment
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {assessmentSkills.map((skill) => (
                    <Badge
                      key={skill.id}
                      variant="secondary"
                      className="text-sm"
                    >
                      {skill.name}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Assessment Questions Card - shows for all assessment types */}
          <Card className="mt-6">
            <CardHeader>
              <div className="flex items-center">
                <Users className="mr-2 h-5 w-5" />
                <CardTitle>Assessment Questions</CardTitle>
              </div>
              <CardDescription>
                Questions included in this assessment
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isAllowed && (
                  <div className="flex gap-2 flex-wrap">
                    <AssignAssessmentForm assessmentId={assessment.id} />
                    {user?.isAdmin && (
                      <>
                        {/* <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            navigate(`/assessment-assignments/${assessment.id}`)
                          }
                        >
                          <UserPlus className="mr-2 h-4 w-4" />
                          View All Assignments
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            // First fetch the reports for this assessment
                            apiRequest(
                              `/api/assessments/${assessment.id}/reports`,
                            )
                              .then((response) => {
                                if (
                                  response.success &&
                                  response.data.length > 0
                                ) {
                                  // Navigate to the first report
                                  navigate(
                                    `/assessment-reports/${response.data[0].id}`,
                                  );
                                } else {
                                  toast({
                                    title: "No reports available",
                                    description:
                                      "This assessment doesn't have any reports yet",
                                  });
                                }
                              })
                              .catch((error) => {
                                toast({
                                  title: "Error loading reports",
                                  description: error.message,
                                  variant: "destructive",
                                });
                              });
                          }}
                        >
                          <BarChart className="mr-2 h-4 w-4" />
                          View Reports
                        </Button> */}
                      </>
                    )}
                  </div>
                )}

                <div className="mt-4">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-md font-medium">
                      Competencies Assessed
                    </h3>

                    {user?.isAdmin && (
                      <Dialog
                        open={csvImportDialogOpen}
                        onOpenChange={setCsvImportDialogOpen}
                      >
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <FileUp className="mr-2 h-4 w-4" />
                            Import Questions
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl  max-h-[90vh] overflow-scroll">
                          <DialogHeader>
                            <DialogTitle>Add Your Questions</DialogTitle>
                          </DialogHeader>
                          <CSVImportForm
                            onDataPrepared={handleCsvDataImport}
                            isLoading={isImporting}
                            assessment={assessment}
                          />
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>

                  {(() => {
                    // Get questions array based on format (micro assessment vs regular)
                    const questionsArray =
                      assessment.questions?.questions &&
                      Array.isArray(assessment.questions.questions)
                        ? assessment.questions.questions
                        : Array.isArray(assessment.questions)
                          ? assessment.questions
                          : [];

                    return questionsArray.length > 0 ? (
                      <div className="border rounded-md overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Competency</TableHead>
                              <TableHead>Question (Self)</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {showAllQuestions
                              ? questionsArray.map(
                                  (
                                    question: {
                                      category?: string;
                                      question?: string;
                                      text?: string;
                                    },
                                    index: number,
                                  ) => (
                                    <TableRow key={index}>
                                      <TableCell className="font-medium">
                                        {question.category || "Uncategorized"}
                                      </TableCell>
                                      <TableCell>
                                        {question.question || question.text}
                                      </TableCell>
                                    </TableRow>
                                  ),
                                )
                              : questionsArray.slice(0, 5).map(
                                  (
                                    question: {
                                      category?: string;
                                      question?: string;
                                      text?: string;
                                    },
                                    index: number,
                                  ) => (
                                    <TableRow key={index}>
                                      <TableCell className="font-medium">
                                        {question.category || "Uncategorized"}
                                      </TableCell>
                                      <TableCell>
                                        {question.question || question.text}
                                      </TableCell>
                                    </TableRow>
                                  ),
                                )}
                          </TableBody>
                        </Table>
                        {questionsArray.length > 5 && (
                          <div className="py-2 px-4 bg-muted text-center flex justify-center items-center space-x-2">
                            <span className="text-sm">
                              {showAllQuestions
                                ? `Showing all ${questionsArray.length} questions`
                                : `Showing 5 of ${questionsArray.length} questions`}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setShowAllQuestions(!showAllQuestions)
                              }
                            >
                              {showAllQuestions ? "Show Less" : "View All"}
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-10 border rounded-md bg-muted/10">
                        <p className="text-muted-foreground mb-4">
                          No assessment questions defined
                        </p>
                        {user?.isAdmin && (
                          <p className="text-sm text-muted-foreground">
                            {/* Use the "Import Questions" button to add questions
                            from a CSV file */}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </CardContent>
          </Card>

          {assessment.type === "external" && assessment.externalLink && (
            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mr-2 h-5 w-5"
                  >
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                  </svg>
                  <CardTitle>External Assessment</CardTitle>
                </div>
                <CardDescription>
                  This assessment is linked to an external platform
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col">
                  <div className="text-sm font-medium mb-2">External URL</div>
                  <a
                    href={assessment.externalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 hover:underline flex items-center text-sm"
                  >
                    {assessment.externalLink}
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="ml-1"
                    >
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                      <polyline points="15 3 21 3 21 9"></polyline>
                      <line x1="10" y1="14" x2="21" y2="3"></line>
                    </svg>
                  </a>
                </div>

                <Button
                  className="w-full bg-green-600 hover:bg-green-700"
                  onClick={() => {
                    // Get assignment data from the API and redirect via our centralized component
                    toast({
                      title: "Finding assignment details...",
                      description:
                        "Preparing to launch the external assessment.",
                    });
                    // Fetch active assignment for this assessment and the current user
                    apiRequest(
                      `/api/assessment-assignments/by-assessment/${assessment.id}`,
                    )
                      .then((response) => {
                        if (
                          response.success &&
                          response.data &&
                          response.data.length > 0
                        ) {
                          const assignment = response.data[0]; // Use the first available assignment
                          navigate(`/external-assessment/${assignment.id}`);
                        } else {
                          // Fallback if no assignment exists
                          toast({
                            title: "No active assignment found",
                            description:
                              "Creating a new assignment for this assessment.",
                            variant: "default",
                          });
                          // Create a new assignment and then redirect
                          apiRequest(`/api/assessment-assignments`, {
                            method: "POST",
                            body: JSON.stringify({
                              assessmentId: assessment.id,
                              assignedToUserId: user?.id,
                            }),
                          }).then((assignResponse) => {
                            if (assignResponse.success && assignResponse.data) {
                              navigate(
                                `/external-assessment/${assignResponse.data.id}`,
                              );
                            } else {
                              toast({
                                title: "Error",
                                description:
                                  "Could not create assignment. Opening direct link instead.",
                                variant: "destructive",
                              });
                              window.open(assessment.externalLink, "_blank");
                            }
                          });
                        }
                      })
                      .catch((err) => {
                        console.error("Error finding assignment:", err);
                        toast({
                          title: "Error",
                          description:
                            "Could not find or create assignment. Opening direct link instead.",
                          variant: "destructive",
                        });
                        window.open(assessment.externalLink, "_blank");
                      });
                  }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mr-2"
                  >
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                  </svg>
                  Start Assessment
                </Button>
              </CardContent>
            </Card>
          )}

          {assessmentLearningPaths.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mr-2 h-5 w-5"
                  >
                    <path d="M14 9l6 6-6 6"></path>
                    <path d="M4 4l6 6-6 6"></path>
                  </svg>
                  <CardTitle>Learning Paths</CardTitle>
                </div>
                <CardDescription>
                  This assessment is part of the following learning paths
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {assessmentLearningPaths.map((path) => (
                    <div
                      key={path.id}
                      className="p-3 rounded-md border flex items-center justify-between"
                    >
                      <div>
                        <h3 className="font-medium">{path.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {path.description.substring(0, 100)}
                          {path.description.length > 100 ? "..." : ""}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/learning-paths/${path.id}`)}
                      >
                        View
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {assessment.is360Assessment && (
            <Card className="mt-6">
              <CardHeader>
                <div className="flex items-center">
                  <Users className="mr-2 h-5 w-5" />
                  <CardTitle>360 Degree Feedback Assessment</CardTitle>
                </div>
                <CardDescription>
                  Multi-rater assessment based on Lominger competencies
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-1">
                        Maximum Respondents
                      </h3>
                      <p className="text-lg font-medium">
                        {assessment.maxRespondents || "Not specified"}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-1">
                        Response Deadline
                      </h3>
                      <p className="text-lg font-medium">
                        {assessment.responseDeadline
                          ? new Date(
                              assessment.responseDeadline,
                            ).toLocaleDateString()
                          : "No deadline"}
                      </p>
                    </div>
                  </div>

                  {user?.isAdmin && (
                    <div className="mt-4 space-x-2">
                      {/* Primary action - Assign to Employee */}
                      <AssignAssessmentForm assessmentId={assessment.id} />

                      {/* Secondary action - View all assignments */}
                      <Button
                        variant="outline"
                        onClick={() =>
                          navigate(`/assessment-assignments/${assessment.id}`)
                        }
                      >
                        <UserPlus className="mr-2 h-4 w-4" />
                        View All Assignments
                      </Button>

                      <Button
                        variant="outline"
                        onClick={() => {
                          // This is an admin-only API endpoint, not an external assessment
                          // It's okay to use window.open directly here since it's not part of the external assessment flow
                          window.open(
                            `/api/assessments-360/init-template`,
                            "_blank",
                          );
                        }}
                      >
                        <Send className="mr-2 h-4 w-4" />
                        Initialize Template
                      </Button>
                    </div>
                  )}

                  <div className="mt-6">
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="text-md font-medium">
                        Competencies Assessed
                      </h3>

                      {user?.isAdmin && (
                        <Dialog
                          open={csvImportDialogOpen}
                          onOpenChange={setCsvImportDialogOpen}
                        >
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              <FileUp className="mr-2 h-4 w-4" />
                              Import Questions
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Add Your Questions</DialogTitle>
                            </DialogHeader>
                            <CSVImportForm
                              onDataPrepared={handleCsvDataImport}
                              isLoading={isImporting}
                              assessment={assessment}
                            />
                          </DialogContent>
                        </Dialog>
                      )}
                    </div>

                    {assessment.questions && assessment.questions.length > 0 ? (
                      <div>
                        <div className="mb-4">
                          <h4 className="text-sm font-medium mb-2">
                            Response Scale
                          </h4>
                          <div className="flex items-center justify-between px-4 py-2 bg-muted/30 rounded-md">
                            <span className="text-xs">
                              <strong>1:</strong> Strongly Disagree
                            </span>
                            <span className="text-xs">
                              <strong>2:</strong> Disagree
                            </span>
                            <span className="text-xs">
                              <strong>3:</strong> Neutral
                            </span>
                            <span className="text-xs">
                              <strong>4:</strong> Agree
                            </span>
                            <span className="text-xs">
                              <strong>5:</strong> Strongly Agree
                            </span>
                          </div>
                        </div>

                        {/* Import and use the LikertScaleQuestionnaire component */}
                        <LikertScaleQuestionnaire
                          questions={assessment.questions}
                          showAll={showAllQuestions}
                          onToggleShowAll={() =>
                            setShowAllQuestions(!showAllQuestions)
                          }
                        />
                      </div>
                    ) : (
                      <div className="text-center py-10 border rounded-md bg-muted/10">
                        <p className="text-muted-foreground mb-4">
                          No assessment questions defined
                        </p>
                        {user?.isAdmin && (
                          <p className="text-sm text-muted-foreground">
                            Use the "Import Questions" button to add questions
                            from a CSV file
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
