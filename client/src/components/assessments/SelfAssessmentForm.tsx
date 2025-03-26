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

  // Fetch assessment questions
  const { data: assessmentData, isLoading: isLoadingQuestions, error: questionsError } = useQuery({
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
  const { data: existingResponseData, isLoading: isLoadingExistingResponse, error: existingResponseError } = useQuery({
    queryKey: [`/api/assessments-360/assignments/${assignmentId}/self-assessment`],
    enabled: !!assignmentId,
  });
  
  console.log(`Loading existing self assessment for assignment: ${assignmentId}`, 
    { success: existingResponseData?.success, hasData: !!existingResponseData?.data, error: existingResponseError });
  
  // Handle success response in useEffect
  useEffect(() => {
    if (existingResponseData?.success && existingResponseData?.data) {
      setExistingResponse(existingResponseData.data);
    }
  }, [existingResponseData]);

  const form = useForm<ResponseFormValues>({
    resolver: zodResolver(responseSchema),
    defaultValues: {
      responses: [],
    },
  });

  useEffect(() => {
    if (assessmentData?.success && assessmentData?.data?.questions) {
      // Initialize form with assessment questions
      const initialResponses = assessmentData.data.questions.map((question: Question) => ({
        questionId: question.id,
        rating: "",
        comments: "",
      }));
      
      form.reset({ responses: initialResponses });
    }
  }, [assessmentData, form]);

  useEffect(() => {
    if (existingResponseData?.success && existingResponseData?.data) {
      // Pre-fill the form with existing responses
      console.log("Existing response data:", existingResponseData.data);
      setIsSaved(true); // Mark as saved if we have any existing response
      
      // Handle different response formats from backend
      let existingAnswers: any[] = [];
      
      // Try to extract answers from different possible formats
      if (existingResponseData.data.responseData?.answers) {
        // Normal format from database
        existingAnswers = existingResponseData.data.responseData.answers;
      } else if (existingResponseData.data.responses) {
        // Direct responses format
        existingAnswers = existingResponseData.data.responses;
      } else if (Array.isArray(existingResponseData.data)) {
        // Direct array format
        existingAnswers = existingResponseData.data;
      }
      
      console.log("Parsed existing answers:", existingAnswers);
      
      // Only proceed if we have something to work with
      if (existingAnswers && existingAnswers.length > 0) {
        // Map the existing responses to the form structure
        const formattedResponses = form.getValues().responses.map(response => {
          const existingAnswer = existingAnswers.find(
            (answer: any) => answer.questionId === response.questionId
          );
          
          if (existingAnswer) {
            return {
              questionId: response.questionId,
              rating: (existingAnswer.rating || existingAnswer.answer || "").toString(),
              comments: existingAnswer.comments || "",
            };
          }
          
          return response;
        });
        
        form.reset({ responses: formattedResponses });
      }
    }
  }, [existingResponseData, form]);

  const submitMutation = useMutation({
    mutationFn: async (data: ResponseFormValues) => {
      return apiRequest('/api/assessments-360/assignments/' + assignmentId + '/self-assessment', {
        method: 'POST',
        body: JSON.stringify({
          responses: data.responses,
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
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              value={field.value}
                              className="flex flex-col space-y-1"
                            >
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="1" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  1 - Not a strength
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="2" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  2 - Somewhat effective
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="3" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  3 - Effective
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="4" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  4 - Very effective
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="5" />
                                </FormControl>
                                <FormLabel className="font-normal">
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