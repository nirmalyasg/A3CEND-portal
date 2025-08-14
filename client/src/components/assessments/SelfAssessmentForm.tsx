import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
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
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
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
      rating: z.string(),
      comments: z.string().optional(),
    })
  ),
});

type ResponseFormValues = z.infer<typeof responseSchema>;

export default function SelfAssessmentForm({ assessmentId, assignmentId, status }: SelfAssessmentFormProps) {
  const { toast } = useToast();
  const [isSaved, setIsSaved] = useState(false);
  const [existingResponse, setExistingResponse] = useState<any>(null);
  const isCompleted = status === "completed";

  // Define interfaces for the API responses
  interface AssessmentQuestionData {
    id: number;
    title: string;
    description?: string;
    type: string;
    questions: Question[];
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

  // Log data for debugging
  console.log(`Loading assessment questions for assignment: ${assignmentId}`, 
    { success: assessmentData?.success, hasData: !!assessmentData?.data, error: questionsError });
    
  // For debugging - make a direct fetch to verify the endpoint is working
  useEffect(() => {
    if (assignmentId) {
      const checkEndpoint = async () => {
        try {
          console.log(`Checking endpoint: /api/assessments-360/assignments/${assignmentId}/assessment`);
          const response = await fetch(`/api/assessments-360/assignments/${assignmentId}/assessment`);
          const result = await response.json();
          console.log("Direct fetch result:", result);
        } catch (error) {
          console.error("Error with direct fetch:", error);
        }
      };
      
      checkEndpoint();
    }
  }, [assignmentId]);

  // Fetch any existing self assessment response
  const { data: existingResponseData, isLoading: isLoadingExistingResponse, error: existingResponseError } = useQuery<ApiResponse<AssessmentResponseData>>({
    queryKey: [`/api/assessments-360/assignments/${assignmentId}/self-assessment`],
    enabled: !!assignmentId,
  });
  
  console.log(`Loading existing self assessment for assignment: ${assignmentId}`, 
    { success: existingResponseData?.success, hasData: !!existingResponseData?.data, error: existingResponseError });
  
  const form = useForm<ResponseFormValues>({
    resolver: zodResolver(responseSchema),
    defaultValues: {
      responses: [],
    },
  });

  // First, set up initial form with questions
  useEffect(() => {
    if (assessmentData?.success && assessmentData?.data?.questions) {
      console.log("Setting up initial questions form");
      // Initialize form with assessment questions
      const initialResponses = assessmentData.data.questions.map((question: Question) => ({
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
        
        // Debug the actual structure
        console.log("Existing response structure:", JSON.stringify(existingResponseData.data, null, 2));
        
        // Only proceed if we have the assessment data and questions
        if (assessmentData?.success && assessmentData?.data?.questions) {
          const questions = assessmentData.data.questions;
          console.log("Have questions, preparing to fill form with existing data");
          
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

  const submitMutation = useMutation({
    mutationFn: async (data: ResponseFormValues) => {
      // Log the complete form data before submitting
      console.log("Form data to be submitted:", JSON.stringify(data, null, 2));
      
      // Validate that we have at least one answered question
      const hasRatings = data.responses.some(r => r.rating && r.rating !== "");
      if (!hasRatings) {
        throw new Error("Please provide at least one rating before submitting.");
      }
      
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
        }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Assessment saved",
        description: "Your self assessment has been saved successfully.",
      });
      setIsSaved(true);
      // Invalidate the query to refresh the data
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}/self-assessment`] });
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}`] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error saving assessment",
        description: error.message || "There was an error saving your assessment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ResponseFormValues) => {
    console.log("Form submitted with values:", data);
    
    // Prevent submission if the form is completed
    if (isCompleted) {
      toast({
        title: "Form is locked",
        description: "This assessment has been completed and cannot be modified.",
        variant: "destructive",
      });
      return;
    }
    
    // Add validation to check if at least one question has a rating
    if (!data.responses.some(response => response.rating && response.rating !== "")) {
      toast({
        title: "Validation Error",
        description: "Please provide at least one rating before submitting.",
        variant: "destructive",
      });
      return;
    }
    submitMutation.mutate(data);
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

  const { questions = [], title = "Self Assessment" } = assessmentData.data;

  return (
    <div className="space-y-6">
      {isCompleted ? (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertTitle>Assessment Completed</AlertTitle>
          <AlertDescription>
            Your self assessment has been completed successfully. The assessment is now locked.
          </AlertDescription>
        </Alert>
      ) : isSaved ? (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertTitle>Assessment Saved</AlertTitle>
          <AlertDescription>
            Your self assessment has been saved successfully. You can still make changes if needed.
          </AlertDescription>
        </Alert>
      ) : null}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {questions.map((question: Question, index: number) => (
            <Card key={question.id} className={`border-muted-foreground/20 ${isCompleted ? 'opacity-90' : ''}`}>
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
                        <FormControl>
                          {isCompleted ? (
                            // Display selected rating as text when completed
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
                          ) : (
                            // Interactive radio buttons when not completed
                            <RadioGroup
                              onValueChange={(val) => {
                                console.log(`Question ${index + 1} (ID: ${question.id}): Setting value to ${val}`);
                                field.onChange(val);
                              }}
                              defaultValue={field.value}
                              value={field.value}
                              className="flex flex-col space-y-1"
                            >
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="1" id={`q${question.id}-rating-1`} />
                                </FormControl>
                                <FormLabel className="font-normal" htmlFor={`q${question.id}-rating-1`}>
                                  1 - Not a strength
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="2" id={`q${question.id}-rating-2`} />
                                </FormControl>
                                <FormLabel className="font-normal" htmlFor={`q${question.id}-rating-2`}>
                                  2 - Somewhat effective
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="3" id={`q${question.id}-rating-3`} />
                                </FormControl>
                                <FormLabel className="font-normal" htmlFor={`q${question.id}-rating-3`}>
                                  3 - Effective
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="4" id={`q${question.id}-rating-4`} />
                                </FormControl>
                                <FormLabel className="font-normal" htmlFor={`q${question.id}-rating-4`}>
                                  4 - Very effective
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="5" id={`q${question.id}-rating-5`} />
                                </FormControl>
                                <FormLabel className="font-normal" htmlFor={`q${question.id}-rating-5`}>
                                  5 - Exceptional strength
                                </FormLabel>
                              </FormItem>
                            </RadioGroup>
                          )}
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name={`responses.${index}.comments`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Your Comments</FormLabel>
                        {isCompleted ? (
                          // Display comments as text when completed
                          <div className="p-3 border rounded-md bg-muted/20 min-h-[80px]">
                            {field.value ? field.value : <span className="text-muted-foreground italic">No comments provided</span>}
                          </div>
                        ) : (
                          // Interactive textarea when not completed
                          <FormControl>
                            <Textarea 
                              placeholder="Add any specific examples or context for your rating..."
                              className="resize-none h-[120px]"
                              {...field}
                            />
                          </FormControl>
                        )}
                        {!isCompleted && (
                          <FormDescription>
                            Provide examples that support your rating
                          </FormDescription>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          ))}

          {!isCompleted && (
            <div className="flex justify-end">
              <Button
                type="submit"
                className="w-full md:w-auto"
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSaved ? "Update Assessment" : "Save Assessment"}
              </Button>
            </div>
          )}
        </form>
      </Form>
    </div>
  );
}