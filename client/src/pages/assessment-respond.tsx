import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Badge } from "@/components/ui/badge";

interface Question {
  id: number;
  question: string;
  competency: string;
  category: string;
}

const responseSchema = z.object({
  responses: z.array(
    z.object({
      questionId: z.number(),
      rating: z.string().min(1, "Rating is required"),
      comments: z.string().optional(),
    })
  ),
});

type ResponseFormValues = z.infer<typeof responseSchema>;

// Number of questions to show per page
const QUESTIONS_PER_PAGE = 5;

export default function AssessmentRespondPage() {
  const { token } = useParams<{ token: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [assessmentData, setAssessmentData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [validatedPages, setValidatedPages] = useState<boolean[]>([]);

  const form = useForm<ResponseFormValues>({
    resolver: zodResolver(responseSchema),
    defaultValues: {
      responses: [],
    },
  });

  useEffect(() => {
    const fetchAssessmentData = async () => {
      try {
        setLoading(true);
        console.log("Fetching assessment data for token:", token);
        
        // Get the current host URL (including port)
        const host = window.location.origin;
        const response = await fetch(`${host}/api/assessments-360/respond/${token}`);
        const data = await response.json();
        
        console.log("Response from server:", data);
        
        if (!data.success) {
          setError(data.error || "Failed to load assessment");
          return;
        }
        
        setAssessmentData(data.data);
        
        // Initialize form with assessment questions
        if (data.data.assessment && data.data.assessment.questions) {
          const questions = data.data.assessment.questions;
          const initialResponses = questions.map((question: Question) => ({
            questionId: question.id,
            rating: "",
            comments: "",
          }));
          
          form.reset({ responses: initialResponses });
          
          // Initialize pagination
          const pages = Math.ceil(questions.length / QUESTIONS_PER_PAGE);
          setTotalPages(pages);
          setValidatedPages(Array(pages).fill(false));
          
          console.log(`Assessment has ${questions.length} questions, divided into ${pages} pages`);
        } else {
          console.error("Assessment questions not found in response data:", data.data);
          setError("Could not load assessment questions. Please contact support.");
        }
      } catch (err) {
        setError("Failed to load assessment. Please try again later.");
        console.error("Error fetching assessment data:", err);
      } finally {
        setLoading(false);
      }
    };
    
    if (token) {
      fetchAssessmentData();
    }
  }, [token, form]);
  
  // Function to validate the current page
  const validateCurrentPage = (): boolean => {
    if (!assessmentData?.assessment?.questions) {
      return false;
    }
    
    const startIdx = currentPage * QUESTIONS_PER_PAGE;
    const endIdx = Math.min(startIdx + QUESTIONS_PER_PAGE, assessmentData.assessment.questions.length);
    
    // Get all form values
    const values = form.getValues();
    
    // Check if all questions on the current page have ratings
    for (let i = startIdx; i < endIdx; i++) {
      const response = values.responses[i];
      if (!response?.rating) {
        toast({
          title: "Required fields missing",
          description: "Please provide ratings for all questions before proceeding.",
          variant: "destructive",
        });
        return false;
      }
    }
    
    // Mark this page as validated
    const newValidatedPages = [...validatedPages];
    newValidatedPages[currentPage] = true;
    setValidatedPages(newValidatedPages);
    
    return true;
  };
  
  // Function to navigate to the next page
  const handleNextPage = () => {
    if (validateCurrentPage()) {
      const nextPage = currentPage + 1;
      if (nextPage < totalPages) {
        setCurrentPage(nextPage);
        window.scrollTo(0, 0); // Scroll to top of page
      }
    }
  };
  
  // Function to navigate to the previous page
  const handlePrevPage = () => {
    const prevPage = currentPage - 1;
    if (prevPage >= 0) {
      setCurrentPage(prevPage);
      window.scrollTo(0, 0); // Scroll to top of page
    }
  };
  
  // Function to save current responses as draft
  const saveDraft = async () => {
    try {
      setSubmitting(true);
      
      // Get current form values
      const values = form.getValues();
      
      // Process responses for saving
      const responses = values.responses.map(response => {
        return {
          questionId: response.questionId,
          rating: response.rating ? parseInt(response.rating) : null,
          comments: response.comments || "",
        };
      });
      
      console.log("Saving draft responses:", responses);
      
      const requestData = {
        responses: responses,
        isDraft: true // Mark as draft
      };
      
      // Get the current host URL (including port)
      const host = window.location.origin;
      
      const response = await fetch(`${host}/api/assessments-360/respond/${token}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });
      
      const data = await response.json();
      
      if (!data.success) {
        console.error("Draft save error:", data.error);
        toast({
          title: "Error",
          description: data.error || "Failed to save draft",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "Draft Saved",
        description: "Your responses have been saved as a draft. You can return to complete the assessment later.",
      });
    } catch (err) {
      console.error("Error saving draft:", err);
      toast({
        title: "Error",
        description: "Failed to save draft. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };
  
  const onSubmit = async (values: ResponseFormValues) => {
    try {
      // First validate current page
      if (!validateCurrentPage()) {
        return;
      }
      
      setSubmitting(true);
      
      // Log the values being submitted
      console.log("Submitting assessment responses:", JSON.stringify(values, null, 2));
      
      // Get the current host URL (including port)
      const host = window.location.origin;
      
      // Add additional logging
      console.log(`Sending request to: ${host}/api/assessments-360/respond/${token}`);
      
      const response = await fetch(`${host}/api/assessments-360/respond/${token}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });
      
      console.log("Response status:", response.status);
      const data = await response.json();
      console.log("Response data:", data);
      
      if (!data.success) {
        console.error("Submission error:", data.error);
        toast({
          title: "Error",
          description: data.error || "Failed to submit assessment",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "Success",
        description: "Assessment submitted successfully. Thank you for your feedback!",
      });
      
      // Update local state to show completion
      setAssessmentData({
        ...assessmentData,
        respondent: {
          ...assessmentData.respondent,
          status: "completed",
        }
      });
      
      // Show completion message
      setError("Your assessment has been successfully submitted. Thank you for your participation.");
      
    } catch (err) {
      console.error("Error submitting assessment:", err);
      toast({
        title: "Error",
        description: "Failed to submit assessment. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner size="lg" />
        <span className="ml-2">Loading assessment...</span>
      </div>
    );
  }
  
  if (error) {
    // Display specific error messages with more detail
    const isExpired = error.includes('expired');
    const isCompleted = error.includes('already completed') || error.includes('successfully submitted');
    const isInvalid = error.includes('invalid token') || error.includes('not found');

    return (
      <div className="container mx-auto max-w-3xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle className={isExpired || isCompleted ? (isCompleted ? "text-green-600" : "text-amber-600") : "text-red-600"}>
              {isExpired ? "Assessment Expired" : 
               isCompleted ? "Assessment Successfully Completed" :
               isInvalid ? "Invalid Assessment Link" : "Error"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <p className="mb-4 font-medium">{error}</p>
              
              {isExpired && (
                <p className="text-gray-600">The deadline for this assessment has passed. Please contact the assessment administrator for assistance.</p>
              )}
              
              {isCompleted && (
                <p className="text-gray-600">Thank you for your valuable feedback. Your responses will help {assessmentData?.respondent?.assignedToUserName} in their professional development.</p>
              )}
              
              {isInvalid && (
                <p className="text-gray-600">The assessment link appears to be invalid or has been removed. Please check that you have the correct URL.</p>
              )}
            </div>
          </CardContent>
          {!isCompleted && !isExpired && (
            <CardFooter>
              <Button onClick={() => window.location.reload()}>Try Again</Button>
            </CardFooter>
          )}
        </Card>
      </div>
    );
  }
  
  if (assessmentData?.respondent?.status === "completed") {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-green-600">Assessment Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-green-600 mb-4">Thank you for completing this assessment. Your feedback has been recorded.</p>
            <p>Your insights will help {assessmentData?.learner?.name || assessmentData?.assessmentAssignment?.assignedToUser?.name || "the learner"} in their professional development journey.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Get questions for current page
  const questions = assessmentData?.assessment?.questions || [];
  const startIdx = currentPage * QUESTIONS_PER_PAGE;
  const endIdx = Math.min(startIdx + QUESTIONS_PER_PAGE, questions.length);
  const currentQuestions = questions.slice(startIdx, endIdx);
  
  // Calculate progress percentage
  const progressPercentage = ((currentPage + 1) / totalPages) * 100;

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <Card className="mb-6">
        <CardHeader className="bg-primary/5 pb-2">
          <div className="flex justify-between items-center mb-2">
            <CardTitle className="text-2xl">{assessmentData?.assessment?.title || "360° Assessment"}</CardTitle>
            <Badge variant="outline" className="text-md font-normal">
              {assessmentData?.respondent?.relationship || "Respondent"}
            </Badge>
          </div>
          
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 mb-4">
            <p className="text-lg">
              Hi <span className="font-semibold">{assessmentData?.respondent?.name}</span>, you have been invited by{" "}
              <span className="font-semibold">{assessmentData?.assessmentAssignment?.assignedByUser?.name}</span> to 
              provide feedback for{" "}
              <span className="font-semibold">{assessmentData?.learner?.name || assessmentData?.assessmentAssignment?.assignedToUser?.name || "the learner"}</span>'s 360° assessment.
            </p>
          </div>
          
          <div className="bg-primary-50 p-4 rounded-lg border border-primary/20 mb-2">
            <h2 className="text-xl font-semibold text-primary mb-1">Providing Feedback For:</h2>
            <h3 className="text-2xl font-bold">{assessmentData?.learner?.name || assessmentData?.assessmentAssignment?.assignedToUser?.name || "the learner"}</h3>
          </div>
          <CardDescription className="text-base">
            Please rate how effectively {assessmentData?.learner?.name || assessmentData?.assessmentAssignment?.assignedToUser?.name || "the learner"} demonstrates each behavior below. Your honest feedback is valuable for their development.
          </CardDescription>
          <div className="mt-4">
            <div className="flex justify-between text-sm mb-1">
              <span>Page {currentPage + 1} of {totalPages}</span>
              <span>{startIdx + 1}-{endIdx} of {questions.length} questions</span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>
        </CardHeader>
        
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {currentQuestions.map((question: Question, pageIndex: number) => {
                const indexInFullList = startIdx + pageIndex;
                return (
                  <div key={question.id} className="border rounded-lg p-4 mb-6">
                    <div className="mb-4">
                      <p className="font-semibold mb-2 text-lg">
                        {indexInFullList + 1}. {question.question}
                      </p>
                      {question.competency && (
                        <Badge variant="secondary" className="font-normal">
                          {question.competency}
                        </Badge>
                      )}
                    </div>
                    
                    <FormField
                      control={form.control}
                      name={`responses.${indexInFullList}.rating`}
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel>Rating</FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              value={field.value}
                              className="flex justify-between"
                            >
                              {[1, 2, 3, 4, 5].map((rating) => (
                                <FormItem key={rating} className="flex flex-col items-center space-y-2">
                                  <FormControl>
                                    <RadioGroupItem value={rating.toString()} className="h-5 w-5" />
                                  </FormControl>
                                  <FormLabel className="font-normal cursor-pointer text-center">
                                    {rating}
                                  </FormLabel>
                                </FormItem>
                              ))}
                            </RadioGroup>
                          </FormControl>
                          <div className="text-xs text-gray-500 flex justify-between mt-1">
                            <span>Not effective</span>
                            <span>Very effective</span>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name={`responses.${indexInFullList}.comments`}
                      render={({ field }) => (
                        <FormItem className="mt-4">
                          <FormLabel>Comments (Optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Add any comments or specific examples..."
                              className="resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <input
                      type="hidden"
                      {...form.register(`responses.${indexInFullList}.questionId`)}
                      value={question.id}
                    />
                  </div>
                );
              })}
              
              <div className="pt-4 flex justify-between items-center">
                <div className="flex gap-2">
                  <Button 
                    type="button" 
                    disabled={currentPage === 0} 
                    onClick={handlePrevPage}
                    variant="outline"
                  >
                    Previous
                  </Button>
                  
                  <Button 
                    type="button" 
                    onClick={saveDraft}
                    variant="secondary"
                    disabled={submitting}
                  >
                    {submitting ? <LoadingSpinner size="sm" className="mr-2" /> : null}
                    Save Draft
                  </Button>
                </div>
                
                {currentPage < totalPages - 1 ? (
                  <Button 
                    type="button" 
                    onClick={handleNextPage}
                  >
                    Next
                  </Button>
                ) : (
                  <Button 
                    type="submit" 
                    disabled={submitting}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {submitting ? <LoadingSpinner size="sm" className="mr-2" /> : null}
                    Submit Assessment
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}