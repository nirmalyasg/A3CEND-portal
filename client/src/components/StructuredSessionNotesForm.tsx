import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Save, Calendar, Link as LinkIcon } from "lucide-react";

interface StructuredSessionNotesFormProps {
  sessionId: number;
  onSuccess?: () => void;
}

interface StageInfo {
  label: string;
  description: string;
  requiredFields: string[];
}

// Map of stage information
const stageInfo: Record<string, StageInfo> = {
  "1": {
    label: "Feedback & Goals finalized",
    description: "Initial coaching session to establish feedback and set goals",
    requiredFields: ["feedback", "goals"]
  },
  "2": {
    label: "Goal addressed and Action plan finalized",
    description: "Second session focused on addressing goals and creating an action plan",
    requiredFields: ["newGoal", "actionPlan"]
  },
  "3": {
    label: "Progress of previous goal, new goal and action plan finalized",
    description: "Third session to review progress and set new goals",
    requiredFields: ["previousGoalProgress", "newGoal", "actionPlan"]
  },
  "4": {
    label: "Progress of previous goal, new goal and action plan finalized",
    description: "Fourth session to review progress and set new goals",
    requiredFields: ["previousGoalProgress", "newGoal", "actionPlan"]
  },
  "5": {
    label: "Progress of previous goal, new goal and action plan finalized with Project progress review",
    description: "Final session to review all progress and complete project review",
    requiredFields: ["previousGoalProgress", "newGoal", "actionPlan", "projectReview"]
  }
};

export default function StructuredSessionNotesForm({ sessionId, onSuccess }: StructuredSessionNotesFormProps) {
  const { toast } = useToast();
  const [progressStage, setProgressStage] = useState<string>("1");
  const [feedback, setFeedback] = useState<string>("");
  const [goals, setGoals] = useState<string>("");
  const [previousGoalProgress, setPreviousGoalProgress] = useState<string>("");
  const [newGoal, setNewGoal] = useState<string>("");
  const [actionPlan, setActionPlan] = useState<string>("");
  const [projectReview, setProjectReview] = useState<string>("");
  const [actionStartDate, setActionStartDate] = useState<string>("");
  const [actionEndDate, setActionEndDate] = useState<string>("");
  const [resourceLink, setResourceLink] = useState<string>("");
  const [sessionCount, setSessionCount] = useState<number>(1);
  
  // Fetch existing structured notes to populate the form if needed
  const { data: structuredNotesData } = useQuery<{
    success: boolean;
    data: {
      [key: number]: any[];
      stageInfo: Record<string, StageInfo>;
    };
  }>({
    queryKey: [`/api/coaching-sessions/${sessionId}/structured-notes`],
    enabled: !!sessionId,
  });
  
  // Update session count based on existing notes
  useEffect(() => {
    if (structuredNotesData?.data) {
      // Count how many stages have notes
      let count = 0;
      for (let i = 1; i <= 5; i++) {
        if (structuredNotesData.data[i]?.length > 0) {
          count++;
        }
      }
      
      // Set the default stage to the next available stage
      const nextStage = Math.min(count + 1, 5).toString();
      setProgressStage(nextStage);
      setSessionCount(count + 1);
    }
  }, [structuredNotesData]);
  
  // Mutation to save structured note
  const saveStructuredNoteMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest(`/api/coaching-sessions/${sessionId}/structured-notes`, {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({ 
        title: "Structured note saved",
        description: `Successfully saved progress for stage ${progressStage}`,
      });
      
      // Clear form fields
      if (progressStage === "1") {
        setFeedback("");
        setGoals("");
      } else {
        setPreviousGoalProgress("");
        setNewGoal("");
        setActionPlan("");
        setActionStartDate("");
        setActionEndDate("");
        setResourceLink("");
        if (progressStage === "5") {
          setProjectReview("");
        }
      }
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: [`/api/coaching-sessions/${sessionId}/structured-notes`] });
      queryClient.invalidateQueries({ queryKey: [`/api/coaching-sessions/${sessionId}/notes`] });
      
      // Call onSuccess callback if provided
      if (onSuccess) {
        onSuccess();
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to save structured note",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Handle form submission
  const handleSaveNote = () => {
    // Validate required fields based on current stage
    const stage = Number(progressStage);
    const currentStageInfo = stageInfo[progressStage];
    const validationErrors: string[] = [];
    
    if (stage === 1) {
      if (!feedback.trim()) validationErrors.push("Feedback is required");
      if (!goals.trim()) validationErrors.push("Goals are required");
    } else if (stage === 2) {
      if (!newGoal.trim()) validationErrors.push("New goal is required");
      if (!actionPlan.trim()) validationErrors.push("Action plan is required");
    } else if (stage === 3 || stage === 4) {
      if (!previousGoalProgress.trim()) validationErrors.push("Previous goal progress is required");
      if (!newGoal.trim()) validationErrors.push("New goal is required");
      if (!actionPlan.trim()) validationErrors.push("Action plan is required");
    } else if (stage === 5) {
      if (!previousGoalProgress.trim()) validationErrors.push("Previous goal progress is required");
      if (!newGoal.trim()) validationErrors.push("New goal is required");
      if (!actionPlan.trim()) validationErrors.push("Action plan is required");
      if (!projectReview.trim()) validationErrors.push("Project review is required");
    }
    
    if (validationErrors.length > 0) {
      toast({
        title: "Missing required fields",
        description: validationErrors.join(", "),
        variant: "destructive",
      });
      return;
    }
    
    // Prepare data for saving
    const noteData = {
      progressStage: stage,
      feedback: stage === 1 ? feedback : undefined,
      goals: stage === 1 ? goals : undefined,
      previousGoalProgress: stage >= 3 ? previousGoalProgress : undefined,
      newGoal: stage >= 2 ? newGoal : undefined,
      actionPlan: stage >= 2 ? actionPlan : undefined,
      projectReview: stage === 5 ? projectReview : undefined,
      actionStartDate: actionStartDate || undefined,
      actionEndDate: actionEndDate || undefined,
      resourceLink: resourceLink || undefined,
      sessionCount,
    };
    
    saveStructuredNoteMutation.mutate(noteData);
  };
  
  // Detect which fields to show based on the selected stage
  const showFeedbackAndGoals = progressStage === "1";
  const showPreviousProgress = progressStage === "3" || progressStage === "4" || progressStage === "5";
  const showNewGoalAndActionPlan = progressStage === "2" || progressStage === "3" || progressStage === "4" || progressStage === "5";
  const showProjectReview = progressStage === "5";
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Structured Coaching Session Notes</span>
          <div className="text-sm font-normal">
            Session {sessionCount}/5
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="progress-stage">Progress Stage</Label>
          <Select 
            value={progressStage} 
            onValueChange={setProgressStage}
          >
            <SelectTrigger id="progress-stage">
              <SelectValue placeholder="Select a stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Stage 1: {stageInfo["1"].label}</SelectItem>
              <SelectItem value="2">Stage 2: {stageInfo["2"].label}</SelectItem>
              <SelectItem value="3">Stage 3: {stageInfo["3"].label}</SelectItem>
              <SelectItem value="4">Stage 4: {stageInfo["4"].label}</SelectItem>
              <SelectItem value="5">Stage 5: {stageInfo["5"].label}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {showFeedbackAndGoals && (
          <>
            <div className="space-y-2">
              <Label htmlFor="feedback">Feedback <span className="text-red-500">*</span></Label>
              <Textarea 
                id="feedback" 
                placeholder="Client has shown good progress in leadership skills but needs to improve delegation skills..."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                className="min-h-[120px]"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="goals">Goals <span className="text-red-500">*</span></Label>
              <Textarea 
                id="goals" 
                placeholder="Improve delegation skills and time management over the next 3 months..."
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                className="min-h-[120px]"
              />
            </div>
          </>
        )}
        
        {showPreviousProgress && (
          <div className="space-y-2">
            <Label htmlFor="previous-progress">Progress of Previous Goal <span className="text-red-500">*</span></Label>
            <Textarea 
              id="previous-progress"
              placeholder="Completed reading book and created initial framework for delegation..."
              value={previousGoalProgress}
              onChange={(e) => setPreviousGoalProgress(e.target.value)}
              className="min-h-[120px]"
            />
          </div>
        )}
        
        {showNewGoalAndActionPlan && (
          <>
            <div className="space-y-2">
              <Label htmlFor="new-goal">New Goal <span className="text-red-500">*</span></Label>
              <Textarea 
                id="new-goal"
                placeholder="Learn and implement structured delegation framework within the team..."
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value)}
                className="min-h-[120px]"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="action-plan">Action Plan <span className="text-red-500">*</span></Label>
              <Textarea 
                id="action-plan"
                placeholder="1. Read 'The Art of Delegation' book&#10;2. Create delegation framework&#10;3. Test with three team members..."
                value={actionPlan}
                onChange={(e) => setActionPlan(e.target.value)}
                className="min-h-[120px]"
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-2">
                <Label htmlFor="action-start-date" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Action Start Date
                </Label>
                <Input 
                  id="action-start-date"
                  type="date"
                  value={actionStartDate}
                  onChange={(e) => setActionStartDate(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="action-end-date" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Action End Date
                </Label>
                <Input 
                  id="action-end-date"
                  type="date"
                  value={actionEndDate}
                  onChange={(e) => setActionEndDate(e.target.value)}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="resource-link" className="flex items-center gap-2">
                <LinkIcon className="h-4 w-4" />
                Resource Link
              </Label>
              <Input 
                id="resource-link"
                type="url"
                placeholder="https://example.com/resources/delegation-framework"
                value={resourceLink}
                onChange={(e) => setResourceLink(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Add a link to relevant course content, documents, or resources
              </p>
            </div>
          </>
        )}
        
        {showProjectReview && (
          <div className="space-y-2">
            <Label htmlFor="project-review">Project Progress Review <span className="text-red-500">*</span></Label>
            <Textarea 
              id="project-review"
              placeholder="Overall progression through coaching program has been excellent. Key achievements include..."
              value={projectReview}
              onChange={(e) => setProjectReview(e.target.value)}
              className="min-h-[120px]"
            />
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-end">
        <Button 
          onClick={handleSaveNote}
          disabled={saveStructuredNoteMutation.isPending}
        >
          {saveStructuredNoteMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Progress
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}