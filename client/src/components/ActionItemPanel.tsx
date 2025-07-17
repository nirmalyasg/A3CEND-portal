import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TabsList, TabsTrigger, Tabs, TabsContent } from "@/components/ui/tabs";
import {
  Search,
  Loader2,
  FileText,
  Link as LinkIcon,
  Video,
  Image,
  File,
  Check,
  Table,
  FileCode,
  FileX,
  FileCheck,
  ExternalLink,
  X,
  CircleCheckBig,
  Save,
  ClipboardList,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit,
  Plus,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Spinner } from "@/components/ui/spinner";
import CourseBrowser from "./CourseBrowser";
import { cn } from "@/lib/utils";
import { SelectedResource, SessionNoteType } from "@/pages/coaching-session";
import { UseMutationResult } from "@tanstack/react-query";
import { Textarea } from "./ui/textarea";
import { SessionWithGoals } from "@/pages/coaching/notes-and-actions";
import { NoteTemplateSelector } from "@/components/NoteTemplateSelector";

interface CourseContent {
  id: number;
  courseId: number;
  title: string;
  description?: string;
  contentType: string;
  category: string;
  url?: string;
  fileKey?: string;
  summary?: string;
  status?: string;
  isRequired: boolean;
  metadata?: {
    fileSize?: number;
    mimeType?: string;
    fileName?: string;
  };
}

interface Course {
  id: number;
  title: string;
  description: string;
  content?: CourseContent[];
}

interface ActionItemPanelProps {
  onSelectResource: (resource: SelectedResource | null) => void;
  buttonLabel?: string;
  isAction: boolean;
  selectedResource: SelectedResource | null;
  setActionDueDate: React.Dispatch<React.SetStateAction<Date | undefined>>;
  setIsAction: React.Dispatch<React.SetStateAction<boolean>>;
  learnerId: number;
  setSelectedGoal: React.Dispatch<React.SetStateAction<number | null>>;
  selectedGoal: number | null;
  actionDueDate: Date | undefined;
  handleSaveNote: () => void;
  createNoteMutation?: UseMutationResult<any, unknown, any, unknown>;
  editNote: SessionNoteType|SessionWithGoals | null;
  updateNoteMutation?: UseMutationResult<any, unknown, any, unknown>;
  noteContent: string;
  setNoteContent: React.Dispatch<React.SetStateAction<string>>;
  showIsPrivate?: boolean;
  setIsPrivate?: React.Dispatch<React.SetStateAction<boolean>>;
  isPrivate?: boolean;
}

export default function ActionItemPanel({
  isAction,
  onSelectResource,
  selectedResource,
  setActionDueDate,
  setIsAction,
  buttonLabel = "Action Item",
  learnerId,
  setSelectedGoal,
  selectedGoal,
  actionDueDate,
  handleSaveNote,
  createNoteMutation,
  editNote,
  updateNoteMutation,
  noteContent,
  setNoteContent,
  showIsPrivate,
  isPrivate,
  setIsPrivate,
}: ActionItemPanelProps) {
  const [open, setOpen] = useState(isAction);
  const [selectedCoacheeId, setSelectedCoacheeId] = useState<number | null>(learnerId);

  const [isTemplatesSelectorOpen, setIsTemplatesSelectorOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [templateData, setTemplateData] = useState<any>(null);

  const { data: coacheesData } = useQuery({
    queryKey: ['/api/coach-learner-assignments/my-learners'],
    queryFn: async () => {
      const response = await fetch('/api/coach-learner-assignments/my-learners');
      if (!response.ok) throw new Error('Failed to fetch coachees');
      return response.json();
    },
  });

  const coachees = coacheesData?.data || [];
  


  const onClose = (e: boolean) => {
    setOpen(e);
    setIsAction(e);
  };

  const handleTemplateSelect = (template: any, filledData: any) => {
    // Store template metadata
    setSelectedTemplate(template);
    setTemplateData(filledData);
    
    // Convert template structure to note content
    let noteContent = '';
    
    if (template.templateType === 'structured' && template.content.sections) {
      // Format structured template data
      noteContent = template.content.sections
        .map((section: any) => {
          const value = filledData[section.id] || '';
          return `**${section.title}**\n${value}\n`;
        })
        .join('\n');
    } else if (template.templateType === 'checklist' && template.content.checklistItems) {
      // Format checklist template data
      noteContent = `**${template.title}**\n\n`;
      noteContent += template.content.checklistItems
        .map((item: any) => {
          const checked = filledData[item.id] || item.checked;
          return `${checked ? '☑' : '☐'} ${item.text}`;
        })
        .join('\n');
    } else if (template.templateType === 'freeform') {
      // Format freeform template data
      noteContent = filledData.freeformContent || '';
    }
    
    // Set the note content
    setNoteContent(noteContent);
    
    // Action items are the default for this component
    
    // Close the template selector
    setIsTemplatesSelectorOpen(false);
  };
  return (
    <Dialog open={isAction} onOpenChange={setIsAction}>
      <DialogTrigger asChild>
        {/* <Button variant="outline" size="sm" className="flex items-center" type="button">
          <FileText className="mr-1 h-4 w-4" />
          {buttonLabel}
        </Button> */}
      </DialogTrigger>
      <DialogContent
        className="max-w-3xl max-h-[80vh]"
      >
        <>
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Create Action Item</DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 flex flex-col mt-6">
            <div className="flex-1 overflow-hidden">
              <div>
                <ScrollArea className="h-[50vh]">
                    {/* Coachee Selection */}
                    <div className="my-4">
                      <label className="text-sm font-medium text-gray-700">
                        Assign to Coachee <span className="text-gray-400">(Optional)</span>
                      </label>
                      <Select 
                        value={selectedCoacheeId?.toString() || "no-coachee"} 
                        onValueChange={(value) => setSelectedCoacheeId(value === "no-coachee" ? null : parseInt(value))}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select coachee" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="no-coachee">No coachee</SelectItem>
                          {coachees.map((coachee: any) => (
                            <SelectItem key={coachee.id} value={coachee.learnerId.toString()}>
                              {coachee.learner?.displayName || coachee.learner?.email || `Learner ${coachee.learnerId}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {showIsPrivate && (
                      <div className="my-4">
                        <label className="flex items-center text-sm">
                          <input
                            type="checkbox"
                            checked={isPrivate}
                            onChange={(e) =>
                              setIsPrivate && setIsPrivate(e.target.checked)
                            }
                            className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <span className="text-gray-700">Private</span>
                          <span className="text-gray-400 ml-1">(only visible to you)</span>
                        </label>
                      </div>
                    )}
                  <div className="flex items-center gap-2 mt-2 w-full">

                    <div className="flex flex-wrap items-center gap-2 mr-4">
                      <div className="flex flex-col">
                        <label className="text-sm font-medium text-gray-700">
                          Due Date
                        </label>
                        <input
                          type="date"
                          value={
                            actionDueDate
                              ? actionDueDate.toISOString().split("T")[0]
                              : ""
                          }
                          onChange={(e) => {
                            const date = e.target.value
                              ? new Date(e.target.value)
                              : undefined;
                            setActionDueDate(date);
                          }}
                          className="w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Select due date"
                        />
                      </div>
                      {/* Start and End date fields removed - we now only use Due Date */}
                    </div>

                    <div className="flex gap-2 items-center w-full max-w-lg">
                      <div className="flex flex-col">
                        <label className="text-sm font-medium text-gray-700">
                          Course Resource <span className="text-gray-400">(Optional)</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <CourseBrowser
                            onSelectResource={(resource) => {
                              onSelectResource(resource);
                              // setOpen(false);
                            }}
                            selectedResource={selectedResource}
                          />
                        </div>
                      </div>
                      {selectedResource && (
                        <div className="mt-2 p-2 w-full bg-blue-50 border border-blue-100 rounded flex items-start">
                          <FileCheck className="h-4 w-4 text-blue-600 mt-0.5 mr-2 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            {selectedResource.title && (
                              <p className="text-xs font-medium truncate">
                                {selectedResource.title}
                              </p>
                            )}
                            {selectedResource.courseName && (
                              <p className="text-xs text-muted-foreground truncate">
                                From: {selectedResource.courseName}
                              </p>
                            )}
                            {selectedResource.url && (
                              <div className="flex items-center mt-1">
                                <ExternalLink className="h-3 w-3 mr-1 text-primary" />
                                <a
                                  href={selectedResource.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-primary hover:underline truncate max-w-[200px]"
                                >
                                  {selectedResource.url}
                                </a>
                              </div>
                            )}
                            <div className="flex mt-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 text-[10px] text-blue-600 hover:text-blue-800 p-0 mr-2"
                                onClick={() =>
                                  window.open(selectedResource.url, "_blank")
                                }
                              >
                                <div className="flex items-center gap-2 p-2">
                                  <ExternalLink className="h-3 w-3" />
                                  View
                                </div>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 p-2 text-[10px] text-red-600 hover:text-red-800 p-0"
                                onClick={() => onSelectResource(null)}
                              >
                                <div className="flex items-center gap-2 p-2">
                                  <X className="h-3 w-3 mr-1" />
                                  Clear
                                </div>
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <ActionGoal
                    learnerId={learnerId}
                    setSelectedGoal={setSelectedGoal}
                    selectedGoal={selectedGoal}
                  />
                </ScrollArea>
                {selectedGoal && (
                  <div className="sticky bottom-0 py-2 bg-white flex items-center justify-end">
                    <Button
                      className="flex justify-end"
                      onClick={() => {
                        // Scroll to the content section
                        const contentSection = document.querySelector('[data-content-section]');
                        if (contentSection) {
                          contentSection.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            </div>
            
            {/* Action Item Content */}
            <div className="mt-4 mx-2" data-content-section>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Action Item Details</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsTemplatesSelectorOpen(true)}
                  className="flex items-center gap-2"
                >
                  <ClipboardList className="h-4 w-4" />
                  Use Template
                </Button>
              </div>
              <Textarea
                placeholder="Describe the action to be taken..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                className="mb-3 min-h-[150px] text-sm resize-none focus:ring-1 focus:ring-primary focus:border-primary"
              />

              <div className="flex justify-between items-center">
                <div className="text-xs text-muted-foreground">
                  Create an action item to track follow-ups
                </div>
                <Button
                  onClick={() => {
                    // Pass template metadata if available
                    if (selectedTemplate) {
                      handleSaveNote(selectedTemplate.id, templateData);
                    } else {
                      handleSaveNote();
                    }
                  }}
                  disabled={
                    createNoteMutation?.isPending || !noteContent.trim()
                  }
                  size="default"
                  className="flex items-center gap-1.5"
                >
                  {createNoteMutation?.isPending ||
                  updateNoteMutation?.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                  {editNote ? "Update Action Item" : "Save Action Item"}
                </Button>
              </div>
            </div>
          </div>
        </>
      </DialogContent>
      
      <NoteTemplateSelector
        isOpen={isTemplatesSelectorOpen}
        setIsOpen={setIsTemplatesSelectorOpen}
        onSelectTemplate={handleTemplateSelect}
        onCancel={() => setIsTemplatesSelectorOpen(false)}
      />
    </Dialog>
  );
}

// Type definitions based on shared schema
interface DevelopmentPlan {
  id: number;
  title: string;
  description: string | null;
  status: "draft" | "in_progress" | "completed";
  userId: number;
  startDate: string | null;
  targetCompletionDate: string | null;
  learningPathIds: number[] | null;
  focusAreas: string[] | null;
  duration: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  goals: DevelopmentGoal[];
}

export interface DevelopmentGoal {
  id: number;
  title: string;
  description: string | null;
  status: "not_started" | "in_progress" | "completed";
  planId: number;
  competencyId: number | null;
  skillId: number | null;
  progress: number | null;
  priority: "low" | "medium" | "high";
  startDate: string | null;
  targetCompletionDate: string | null;
  completedDate: string | null;
  learningPathId: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

interface ActionGoalProps {
  learnerId: number;
  setSelectedGoal: React.Dispatch<React.SetStateAction<number | null>>;
  selectedGoal: number | null;
}

function ActionGoal({
  learnerId,
  setSelectedGoal,
  selectedGoal,
}: ActionGoalProps) {
  const [selectedGoals, setSelectedGoals] = useState<DevelopmentGoal[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);

  const fetchPlans = async (): Promise<DevelopmentPlan[]> => {
    const response = await fetch("/api/development-plans/session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        isSession: true,
        learnerId,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to fetch development plans");
    }

    return response.json();
  };

  // Fetch development plans
  const {
    data: plans,
    isLoading,
    isError,
    error,
  } = useQuery<DevelopmentPlan[]>({
    queryKey: ["/api/development-plans/session"],
    queryFn: fetchPlans,
    retry: 1,
  });
  const handlePlanSelect = (value: string) => {
    const planId = parseInt(value);
    setSelectedPlanId(planId);
    const plan = plans?.find((p) => p.id === planId);
    setSelectedGoals(plan?.goals ?? []);
  };
  useEffect(() => {
    if (!selectedGoal) return;
    const matchingPlan = plans?.find((p) =>
      p.goals.some((goal) => goal.id === selectedGoal),
    );
    setSelectedPlanId(matchingPlan?.id ?? null);
    setSelectedGoals(matchingPlan?.goals ?? []);
  }, [selectedGoal, plans]);
  // Filter plans based on active tab
  // const filteredPlans = plans
  //   plans?.filter((plan) => {
  //   if (activeTab === "all") return true;
  //   // return plan.status === activeTab;
  // });

  // Helper function to ensure we properly handle form data from dialog components
  // The form components use Date objects, but our API expects string | null
  function formatPlanDates(plan: any) {
    return {
      ...plan,
      startDate:
        plan.startDate instanceof Date
          ? plan.startDate.toISOString()
          : plan.startDate,
      targetCompletionDate:
        plan.targetCompletionDate instanceof Date
          ? plan.targetCompletionDate.toISOString()
          : plan.targetCompletionDate,
    };
  }

  function formatGoalDates(goal: any) {
    return {
      ...goal,
      startDate:
        goal.startDate instanceof Date
          ? goal.startDate.toISOString()
          : goal.startDate,
      targetCompletionDate:
        goal.targetCompletionDate instanceof Date
          ? goal.targetCompletionDate.toISOString()
          : goal.targetCompletionDate,
      completedDate:
        goal.completedDate instanceof Date
          ? goal.completedDate.toISOString()
          : goal.completedDate,
    };
  }

  // Status badge color mapping
  const getStatusColor = (status: string) => {
    switch (status) {
      case "draft":
        return "bg-slate-500";
      case "in_progress":
        return "bg-blue-500";
      case "completed":
        return "bg-green-500";
      case "not_started":
        return "bg-slate-500";
      default:
        return "bg-slate-500";
    }
  };

  // Priority badge color mapping
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "low":
        return "bg-slate-500";
      case "medium":
        return "bg-yellow-500";
      case "high":
        return "bg-red-500";
      default:
        return "bg-slate-500";
    }
  };

  return (
    <>
      <div className="mx-auto overflow-scroll py-6">
        {/* <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Add a Goal</h1>
        </div>
 */}
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Spinner size="lg" />
          </div>
        ) : isError ? (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              {(error as any)?.message ||
                "Failed to load development plans. Please try again."}
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {!plans || plans.length === 0 ? (
              <Alert className="mb-6">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>No development plans found</AlertTitle>
                <AlertDescription>
                  You don't have any development plans yet. Create one to get
                  started with your professional development journey.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="mb-6">
                <div className="flex flex-col gap-4">
                  <div className="ml-2">
                    <Select
                      value={
                        selectedPlanId ? selectedPlanId.toString() : undefined
                      }
                      onValueChange={handlePlanSelect}
                    >
                      <label className="text-muted-foreground text-sm">
                        Select a Development Plan
                      </label>
                      <SelectTrigger className="w-[300px] mt-1">
                        <SelectValue placeholder="Select a Development Plan" />
                      </SelectTrigger>
                      <SelectContent>
                        {plans?.map((plan) => (
                          <SelectItem key={plan.id} value={plan.id.toString()}>
                            {plan.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedPlanId ? (
                    <Card>
                      <CardContent className="pt-4">
                        {selectedGoals.length === 0 ? (
                          <p className="text-muted-foreground">
                            No goals added to this plan yet.
                          </p>
                        ) : (
                          <div>
                            <div className="flex justify-between items-center mb-4">
                              <h3 className="text-lg font-semibold">
                                Select a Goal
                                {/* ({selectedGoals.length}) */}
                              </h3>
                            </div>
                            <div className="space-y-4">
                              {selectedGoals.map((goal) => (
                                <Card
                                  onClick={() => {
                                    setSelectedGoal(goal.id);
                                  }}
                                  key={goal.id}
                                  className={`border-l-4 hover:border-primary cursor-pointer ${selectedGoal === goal.id ? "border-primary border-l-[#3b82f6] border-2 border-l-4" : ""}`}
                                  style={{
                                    borderLeftColor:
                                      goal.status === "completed"
                                        ? "#10b981"
                                        : "#3b82f6",
                                  }}
                                >
                                  <CardContent className="p-4">
                                    <div className="flex justify-between items-start">
                                      <div>
                                        <div className="flex items-center gap-2">
                                          {goal.status === "completed" && (
                                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                                          )}
                                          <h4 className="font-medium">
                                            {goal.title}
                                          </h4>
                                        </div>
                                        {goal.description && (
                                          <p className="text-sm text-muted-foreground mt-1">
                                            {goal.description}
                                          </p>
                                        )}
                                      </div>
                                      <div className="flex space-x-2 items-center">
                                        {selectedGoal === goal.id && (
                                          <Check className="h-6 w-6 text-primary" />
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                                      {goal.startDate && (
                                        <div className="flex items-center">
                                          <Calendar className="mr-1 h-3 w-3" />
                                          Start:{" "}
                                          {format(
                                            new Date(goal.startDate),
                                            "MMM d, yyyy",
                                          )}
                                        </div>
                                      )}
                                      {goal.targetCompletionDate && (
                                        <div className="flex items-center">
                                          <Clock className="mr-1 h-3 w-3" />
                                          Target:{" "}
                                          {format(
                                            new Date(goal.targetCompletionDate),
                                            "MMM d, yyyy",
                                          )}
                                        </div>
                                      )}
                                      {goal.progress !== null && (
                                        <div className="flex items-center">
                                          Progress: {goal.progress}%
                                        </div>
                                      )}
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ) : null}
                  {/* <>
                  {plans?.map((plan) => (
                    <Card key={plan.id} className="overflow-hidden">
                      <CardHeader className="bg-slate-50">
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle>{plan.title}</CardTitle>
                            <CardDescription>
                              {plan.description}
                            </CardDescription>
                          </div>
                          <div className="flex space-x-2">
                          </div>
                        </div>
                        <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                          {plan.startDate && (
                            <div className="flex items-center">
                              <Calendar className="mr-1 h-4 w-4" />
                              Start:{" "}
                              {format(new Date(plan.startDate), "MMM d, yyyy")}
                            </div>
                          )}
                          {plan.targetCompletionDate && (
                            <div className="flex items-center">
                              <Clock className="mr-1 h-4 w-4" />
                              Target:{" "}
                              {format(
                                new Date(plan.targetCompletionDate),
                                "MMM d, yyyy",
                              )}
                            </div>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <div className="flex justify-between items-center mb-4">
                          <h3 className="text-lg font-semibold">
                            Goals ({plan.goals.length})
                          </h3>
                        </div>

                        {plan.goals.length === 0 ? (
                          <p className="text-muted-foreground">
                            No goals added to this plan yet.
                          </p>
                        ) : (
                          <div className="space-y-4">
                            {plan.goals.map((goal) => (
                              <Card
                                onClick={() => {
                                  setSelectedGoal(goal.id);
                                }}
                                key={goal.id}
                                className={`border-l-4 hover:border-primary cursor-pointer ${selectedGoal === goal.id ? "border-primary border-l-[#3b82f6] border-2 border-l-4" : ""}`}
                                style={{
                                  borderLeftColor:
                                    goal.status === "completed"
                                      ? "#10b981"
                                      : "#3b82f6",
                                }}
                              >
                                <CardContent className="p-4">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <div className="flex items-center gap-2">
                                        {goal.status === "completed" && (
                                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                                        )}
                                        <h4 className="font-medium">
                                          {goal.title}
                                        </h4>
                                      </div>
                                      {goal.description && (
                                        <p className="text-sm text-muted-foreground mt-1">
                                          {goal.description}
                                        </p>
                                      )}
                                    </div>
                                    <div className="flex space-x-2 items-center">
                                       
                                      {selectedGoal === goal.id && (
                                        <Check className="h-6 w-6 text-primary" />
                                      )}
                                     
                                    </div>
                                  </div>
                                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                                    {goal.startDate && (
                                      <div className="flex items-center">
                                        <Calendar className="mr-1 h-3 w-3" />
                                        Start:{" "}
                                        {format(
                                          new Date(goal.startDate),
                                          "MMM d, yyyy",
                                        )}
                                      </div>
                                    )}
                                    {goal.targetCompletionDate && (
                                      <div className="flex items-center">
                                        <Clock className="mr-1 h-3 w-3" />
                                        Target:{" "}
                                        {format(
                                          new Date(goal.targetCompletionDate),
                                          "MMM d, yyyy",
                                        )}
                                      </div>
                                    )}
                                    {goal.progress !== null && (
                                      <div className="flex items-center">
                                        Progress: {goal.progress}%
                                      </div>
                                    )}
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        )}
                      </CardContent>
                      <CardFooter className="bg-slate-50 border-t">
                        <div className="text-xs text-muted-foreground">
                          Created:{" "}
                          {plan.createdAt
                            ? format(new Date(plan.createdAt), "MMM d, yyyy")
                            : "N/A"}
                          {plan.updatedAt &&
                            plan.createdAt !== plan.updatedAt &&
                            ` • Updated: ${format(new Date(plan.updatedAt), "MMM d, yyyy")}`}
                        </div>
                      </CardFooter>
                    </Card>
                  ))}
                  </> */}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
