import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, CheckCircle, ChevronLeft, ChevronRight, Loader2, Save, ExternalLink } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";

interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

interface Question {
  id: number;
  question: string;
  competency: string;
  category?: string;
}

interface SelfAssessmentFormProps {
  assessmentId: number;
  assignmentId: number;
  status: string;
}

const responseSchema = z.object({
  responses: z.array(
    z.object({
      questionId: z.number(),
      rating: z.string().optional(),
      comments: z.string().optional(),
    })
  ),
});

type ResponseFormValues = z.infer<typeof responseSchema>;

export default function PaginatedSelfAssessmentForm({ assessmentId, assignmentId, status }: SelfAssessmentFormProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isSaved, setIsSaved] = useState(false);
  const [existingResponse, setExistingResponse] = useState<any>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  // Use explicit state management for form status
  const [formState, setFormState] = useState<"not_started" | "in_progress" | "completed">(
    status === "completed" ? "completed" : status === "in_progress" ? "in_progress" : "not_started"
  );

  // Define interfaces for the API responses
  interface AssessmentQuestionData {
    id: number;
    title: string;
    description?: string;
    type: string;
    questions: Question[];
    externalLink?: string;
  }

  interface AssessmentResponseData {
    id: number;
    assessmentAssignmentId: number;
    respondentId: number | null;
    isSelfAssessment: boolean;
    responseData: {
      answers: Array<{
        questionId: number;
        answer: number;
        comments: string;
        question?: string;
        category?: string;
      }>;
      comments?: string;
      timestamp: string;
    };
    submittedAt: string;
    createdAt: string;
    updatedAt: string;
  }

  // Fetch assessment questions
  const { data: assessmentData, isLoading: isLoadingQuestions, error: questionsError } = useQuery<ApiResponse<AssessmentQuestionData>>({
    queryKey: [`/api/assessments-360/assignments/${assignmentId}/assessment`],
    enabled: !!assignmentId,
  });

  // Fetch any existing self assessment response
  const { data: existingResponseData, isLoading: isLoadingExistingResponse, error: existingResponseError } = useQuery<ApiResponse<AssessmentResponseData>>({
    queryKey: [`/api/assessments-360/assignments/${assignmentId}/self-assessment`],
    enabled: !!assignmentId,
  });
  
  const form = useForm<ResponseFormValues>({
    resolver: zodResolver(responseSchema),
    defaultValues: {
      responses: [],
    },
  });

  // First, set up initial form with questions
  useEffect(() => {
    if (assessmentData?.success && assessmentData?.data) {
      console.log("Setting up initial questions form");
      
      // Extract questions using the same logic as the questions variable
      const extractedQuestions = (() => {
        const data = assessmentData.data;
        // Handle SkillPulse questions (JSON object with nested questions array)
        if (data.questions?.questions && Array.isArray(data.questions.questions)) {
          return data.questions.questions;
        }
        // Handle regular assessment questions (direct array)
        else if (Array.isArray(data.questions)) {
          return data.questions;
        }
        // Default empty array
        return [];
      })();
      
      // Initialize form with assessment questions
      const initialResponses = extractedQuestions.map((question: Question) => ({
        questionId: question.id,
        rating: "",
        comments: "",
      }));
      
      form.reset({ responses: initialResponses });
    }
  }, [assessmentData, form]);

  // Then, handle the existing response data if available
  useEffect(() => {
    console.log("Processing existing response data:", existingResponseData);
    
    if (existingResponseData?.success && existingResponseData?.data) {
      // We have an existing response, so the form has been saved before
      setIsSaved(true);
      setExistingResponse(existingResponseData.data);
      
      // Check if this assessment has been submitted (not a draft)
      // If submittedAt is not null, it means the assessment was finalized
      if (existingResponseData.data.submittedAt) {
        console.log("Found submitted assessment with timestamp:", existingResponseData.data.submittedAt);
        setFormState("completed");
      } else {
        console.log("Assessment is in progress (draft)");
        setFormState("in_progress");
      }
      
      // Handle different response formats from backend
      let existingAnswers: any[] = [];
      
      try {
        // Extract answers from the response data
        if (existingResponseData.data.responseData?.answers) {
          // Full object format with nested answers
          existingAnswers = existingResponseData.data.responseData.answers;
          console.log("Found answers in responseData.answers:", existingAnswers.length);
        } else if (existingResponseData.data.responseData && 'responses' in existingResponseData.data.responseData) {
          // Direct responses array in responseData
          existingAnswers = (existingResponseData.data.responseData as any).responses;
          console.log("Found answers in responseData.responses:", existingAnswers.length);
        } else if (Array.isArray(existingResponseData.data)) {
          // Direct array format
          existingAnswers = existingResponseData.data;
          console.log("Found answers in direct array:", existingAnswers.length);
        }
        
        // Only proceed if we have the assessment data and questions
        if (assessmentData?.success && assessmentData?.data) {
          // Extract questions using the same logic as elsewhere in this component
          const questions = (() => {
            const data = assessmentData.data;
            // Handle SkillPulse questions (JSON object with nested questions array)
            if (data.questions?.questions && Array.isArray(data.questions.questions)) {
              return data.questions.questions;
            }
            // Handle regular assessment questions (direct array)
            else if (Array.isArray(data.questions)) {
              return data.questions;
            }
            return [];
          })();
          
          if (questions.length === 0) {
            console.warn("Cannot update form - no questions found in assessment data");
            return;
          }
          
          console.log("Have", questions.length, "questions, preparing to fill form with existing data");
          
          // Create responses array from scratch based on questions
          const formattedResponses = questions.map((question: Question) => {
            // Find matching answer in the existing response
            let matchedAnswer: any = null;
            
            // Check for answers in responseData
            if (existingResponseData.data.responseData?.answers) {
              matchedAnswer = existingResponseData.data.responseData.answers.find(
                (a: any) => Number(a.questionId) === Number(question.id)
              );
            }
            
            // If no match in responseData, look elsewhere
            if (!matchedAnswer) {
              // This could be different formats based on how responses are stored
              matchedAnswer = existingAnswers.find(
                (a: any) => Number(a.questionId) === Number(question.id)
              );
            }
            
            if (matchedAnswer) {
              console.log(`Found existing answer for question ID ${question.id}:`, matchedAnswer);
              return {
                questionId: question.id,
                rating: (matchedAnswer.answer || matchedAnswer.rating || "").toString(),
                comments: matchedAnswer.comments || "",
              };
            }
            
            // No existing answer, return empty response for this question
            return {
              questionId: question.id,
              rating: "",
              comments: "",
            };
          });
          
          console.log("Updating form with", formattedResponses.length, "formatted responses");
          form.reset({ responses: formattedResponses });
        } else {
          console.warn("Cannot update form - no questions data available");
        }
      } catch (error) {
        console.error("Error processing existing response data:", error);
      }
    }
  }, [existingResponseData, assessmentData, form]);

  // Save Draft Mutation - For saving progress without completing
  const saveDraftMutation = useMutation({
    mutationFn: async (data: ResponseFormValues) => {
      // Log the complete form data before submitting
      console.log("Saving draft:", JSON.stringify(data, null, 2));
      
      return apiRequest('/api/assessments-360/assignments/' + assignmentId + '/self-assessment', {
        method: 'POST',
        body: JSON.stringify({
          responses: data.responses.map(response => ({
            ...response,
            // Ensure questionId is a number and rating is a string
            questionId: Number(response.questionId),
            rating: response.rating?.toString() || "",
            comments: response.comments || ""
          })),
          isDraft: true // Add flag to indicate this is a draft
        }),
      });
    },
    onSuccess: (data) => {
      console.log("Draft save success response:", data);
      toast({
        title: "Draft saved",
        description: "Your progress has been saved. You can return to this assessment later.",
      });
      setIsSaved(true);
      setFormState("in_progress");
      // Invalidate the query to refresh the data
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}/self-assessment`] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error saving draft",
        description: error.message || "There was an error saving your progress. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Final Submit Mutation - For completing the assessment
  const submitFinalMutation = useMutation({
    mutationFn: async (data: ResponseFormValues) => {
      // Log the complete form data before submitting
      console.log("Submitting final assessment:", JSON.stringify(data, null, 2));
      
      // Validate that we have enough responses
      const answeredQuestions = data.responses.filter(r => r.rating && r.rating !== "").length;
      const totalQuestions = assessmentData?.data?.questions?.length || 0;
      const requiredResponses = Math.ceil(totalQuestions * 0.75); // Require at least 75% completion
      
      if (answeredQuestions < requiredResponses) {
        throw new Error(`Please answer at least ${requiredResponses} out of ${totalQuestions} questions before final submission.`);
      }
      
      const payload = {
        responses: data.responses.map(response => ({
          ...response,
          // Ensure questionId is a number and rating is a string
          questionId: Number(response.questionId),
          rating: response.rating?.toString() || "",
          comments: response.comments || ""
        })),
        isDraft: false // Explicitly set isDraft to false for final submission
      };
      
      console.log("Final submission payload with isDraft=false:", JSON.stringify(payload, null, 2));
      
      return apiRequest('/api/assessments-360/assignments/' + assignmentId + '/self-assessment', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: (data) => {
      console.log("Final submission success response:", data);
      toast({
        title: "Assessment completed",
        description: "Your assessment has been submitted successfully and is now locked.",
        variant: "default",
      });
      setIsSaved(true);
      setFormState("completed");
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}/self-assessment`] });
      
      // Force refetch the assignment to update status
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}`] });
      }, 500);
    },
    onError: (error: Error) => {
      toast({
        title: "Error submitting assessment",
        description: error.message || "There was an error submitting your assessment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const saveDraft = () => {
    const data = form.getValues();
    saveDraftMutation.mutate(data);
  };

  const submitFinal = () => {
    const data = form.getValues();
    
    // Confirm before final submission
    if (window.confirm("Are you sure you want to submit your assessment? You will not be able to make changes after final submission.")) {
      submitFinalMutation.mutate(data);
    }
  };

  // Navigation functions
  const navigateToQuestion = (index: number) => {
    // Save the current form state
    const currentValues = form.getValues();
    
    // Go to the specified question index if it's valid
    if (index >= 0 && index < (assessmentData?.data?.questions?.length || 0)) {
      setCurrentQuestionIndex(index);
    }
  };

  const nextQuestion = () => {
    navigateToQuestion(currentQuestionIndex + 1);
  };

  const prevQuestion = () => {
    navigateToQuestion(currentQuestionIndex - 1);
  };

  if (isLoadingQuestions || isLoadingExistingResponse) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading assessment questions...</span>
      </div>
    );
  }

  if (!assessmentData?.success || !assessmentData?.data) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          Unable to load assessment questions. Please try again later.
          {questionsError && (
            <div className="mt-2">
              <details>
                <summary>Error details</summary>
                <pre className="text-xs mt-2 p-2 bg-black/10 rounded overflow-auto">
                  {JSON.stringify(questionsError, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </AlertDescription>
      </Alert>
    );
  }
  
  // Handle external assessment type - redirect to the centralized external assessment redirect component
  if (assessmentData.data.type === "external" && assessmentData.data.externalLink) {
    // Use useEffect with proper dependencies to handle the redirection
    useEffect(() => {
      console.log("External assessment detected, redirecting to external assessment handler");
      
      // Use the navigate hook to redirect to the external assessment redirect component
      navigate(`/external-assessment/${assignmentId}`);
      
    }, [navigate, assignmentId]); // Include all dependencies

    return (
      <Alert className="bg-blue-50 border-blue-200">
        <ExternalLink className="h-4 w-4 text-blue-600" />
        <AlertTitle>External Assessment</AlertTitle>
        <AlertDescription>
          This assessment is hosted on an external platform. Redirecting you to the external assessment handler...
          <div className="mt-4 flex items-center">
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            <span>Redirecting...</span>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // Handle both regular assessment questions (direct array) and SkillPulse questions (JSON object with nested questions array)
  const questions = (() => {
    const data = assessmentData.data;
    // Handle SkillPulse questions (JSON object with nested questions array)
    if (data.questions?.questions && Array.isArray(data.questions.questions)) {
      return data.questions.questions;
    }
    // Handle regular assessment questions (direct array)
    else if (Array.isArray(data.questions)) {
      return data.questions;
    }
    // Default empty array
    return [];
  })();
  
  const { title = "Self Assessment" } = assessmentData.data;
  const totalQuestions = questions.length;
  const currentQuestion = questions[currentQuestionIndex] || { id: 0, question: "", competency: "", category: "" };
  
  // Calculate progress
  const answeredQuestions = form.getValues().responses.filter(r => r.rating && r.rating !== "").length;
  const progressPercentage = Math.round((answeredQuestions / totalQuestions) * 100);

  // Generate a list of question statuses for navigation
  const questionStatuses = form.getValues().responses.map(r => !!r.rating && r.rating !== "");

  return (
    <div className="space-y-6">
      {/* Status alerts based on form state */}
      {formState === "completed" ? (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertTitle>Assessment Completed</AlertTitle>
          <AlertDescription>
            Your assessment has been completed and submitted successfully. The assessment is now locked.
          </AlertDescription>
        </Alert>
      ) : formState === "in_progress" && isSaved ? (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertTitle>Progress Saved</AlertTitle>
          <AlertDescription>
            Your progress has been saved. You can continue completing the assessment or submit it when you're ready.
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Assessment title and progress bar */}
      <div className="flex flex-col space-y-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        <div className="flex items-center gap-2">
          <Progress value={progressPercentage} className="h-2 flex-1" />
          <span className="text-sm font-medium">
            {answeredQuestions}/{totalQuestions} questions completed
          </span>
        </div>
      </div>

      {/* Question number navigation */}
      {formState !== "completed" && (
        <div className="flex flex-wrap gap-1">
          {questions.map((q, idx) => (
            <Button
              key={q.id}
              variant={currentQuestionIndex === idx ? "default" : questionStatuses[idx] ? "outline" : "ghost"}
              size="sm"
              className={`min-w-[36px] ${questionStatuses[idx] ? "bg-green-50 text-green-800 border-green-200" : ""}`}
              onClick={() => navigateToQuestion(idx)}
            >
              {idx + 1}
            </Button>
          ))}
        </div>
      )}

      <Form {...form}>
        <form className="space-y-8">
          {/* Show only current question when not completed */}
          {formState !== "completed" ? (
            <Card key={currentQuestion.id} className="border-muted-foreground/20">
              <CardHeader className="pb-2 bg-muted/30">
                <CardTitle className="text-md flex items-center justify-between">
                  <span>Question {currentQuestionIndex + 1} of {totalQuestions}</span>
                  <span>{currentQuestion.competency}</span>
                </CardTitle>
                <CardDescription>
                  {currentQuestion.category && (
                    <span className="text-xs uppercase font-semibold">{currentQuestion.category}</span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="mb-4">
                  <p className="text-md">{currentQuestion.question}</p>
                </div>
                
                <div className="grid gap-6">
                  <FormField
                    control={form.control}
                    name={`responses.${currentQuestionIndex}.rating`}
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel>Your Rating</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={(val) => {
                              field.onChange(val);
                              // Auto-save after rating selection (optional)
                              if (formState === "not_started" || formState === "in_progress") {
                                setFormState("in_progress");
                              }
                            }}
                            defaultValue={field.value}
                            value={field.value}
                            className="flex flex-col space-y-1"
                            disabled={formState === "completed"} // Disable when assessment is completed
                          >
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="1" id={`q${currentQuestion.id}-rating-1`} />
                              </FormControl>
                              <FormLabel className="font-normal" htmlFor={`q${currentQuestion.id}-rating-1`}>
                                1 - Not a strength
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="2" id={`q${currentQuestion.id}-rating-2`} />
                              </FormControl>
                              <FormLabel className="font-normal" htmlFor={`q${currentQuestion.id}-rating-2`}>
                                2 - Somewhat effective
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="3" id={`q${currentQuestion.id}-rating-3`} />
                              </FormControl>
                              <FormLabel className="font-normal" htmlFor={`q${currentQuestion.id}-rating-3`}>
                                3 - Effective
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="4" id={`q${currentQuestion.id}-rating-4`} />
                              </FormControl>
                              <FormLabel className="font-normal" htmlFor={`q${currentQuestion.id}-rating-4`}>
                                4 - Very effective
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="5" id={`q${currentQuestion.id}-rating-5`} />
                              </FormControl>
                              <FormLabel className="font-normal" htmlFor={`q${currentQuestion.id}-rating-5`}>
                                5 - Exceptional strength
                              </FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name={`responses.${currentQuestionIndex}.comments`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Your Comments</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Add any specific examples or context for your rating..."
                            className="resize-none h-[120px]"
                            {...field}
                            disabled={formState === "completed"} // Disable when assessment is completed
                            onChange={(e) => {
                              field.onChange(e);
                              if (formState === "not_started" || formState === "in_progress") {
                                setFormState("in_progress");
                              }
                            }}
                          />
                        </FormControl>
                        <FormDescription>
                          Provide examples that support your rating
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-between pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={prevQuestion}
                  disabled={currentQuestionIndex === 0}
                >
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={saveDraft}
                  disabled={saveDraftMutation.isPending}
                >
                  {saveDraftMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Progress
                </Button>
                {currentQuestionIndex < totalQuestions - 1 ? (
                  <Button
                    type="button"
                    variant="default"
                    onClick={nextQuestion}
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="default"
                    onClick={() => {
                      // Show a message to save and submit when on the last question
                      toast({
                        title: "Last Question",
                        description: "You've reached the last question. Save your progress and click 'Submit Final Assessment' when you're ready to complete.",
                      });
                    }}
                    disabled
                  >
                    Last Question
                  </Button>
                )}
              </CardFooter>
            </Card>
          ) : (
            // Show all questions in read-only mode when completed
            questions.map((question: Question, index: number) => (
              <Card key={question.id} className="border-muted-foreground/20 opacity-90">
                <CardHeader className="pb-2 bg-muted/30">
                  <CardTitle className="text-md">
                    {index + 1}. {question.competency}
                  </CardTitle>
                  <CardDescription>
                    {question.category && <span className="text-xs uppercase font-semibold">{question.category}</span>}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="mb-4">
                    <p className="text-md">{question.question}</p>
                  </div>
                  
                  <div className="grid gap-6">
                    <FormField
                      control={form.control}
                      name={`responses.${index}.rating`}
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel>Your Rating</FormLabel>
                          <div className="pl-2 text-md font-medium">
                            {field.value ? 
                              `${field.value} - ${
                                field.value === "1" ? "Not a strength" :
                                field.value === "2" ? "Somewhat effective" : 
                                field.value === "3" ? "Effective" :
                                field.value === "4" ? "Very effective" :
                                "Exceptional strength"
                              }` 
                              : "Not rated"}
                          </div>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name={`responses.${index}.comments`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Your Comments</FormLabel>
                          <div className="p-3 border rounded-md bg-muted/20 min-h-[80px]">
                            {field.value ? field.value : <span className="text-muted-foreground italic">No comments provided</span>}
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            ))
          )}

          {/* Bottom action buttons */}
          {formState !== "completed" && (
            <div className="flex justify-between">
              <Button
                type="button"
                variant="outline"
                className="w-full md:w-auto"
                onClick={saveDraft}
                disabled={saveDraftMutation.isPending}
              >
                {saveDraftMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <Save className="mr-2 h-4 w-4" />
                Save Progress
              </Button>
              
              <Button
                type="button"
                variant="default"
                className="w-full md:w-auto ml-4"
                onClick={submitFinal}
                disabled={submitFinalMutation.isPending}
              >
                {submitFinalMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Submit Final Assessment
              </Button>
            </div>
          )}
        </form>
      </Form>
    </div>
  );
}