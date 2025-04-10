import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { LoadingSpinner } from "../../src/components/ui/loading-spinner";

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

export default function AssessmentRespondPage() {
  const { token } = useParams<{ token: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [assessmentData, setAssessmentData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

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
          const initialResponses = data.data.assessment.questions.map((question: Question) => ({
            questionId: question.id,
            rating: "",
            comments: "",
          }));
          
          form.reset({ responses: initialResponses });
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
  
  const onSubmit = async (values: ResponseFormValues) => {
    try {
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
      
      // Show a more detailed completion message after 1 second
      setTimeout(() => {
        setError("Your assessment has been successfully submitted. You can now close this window.");
      }, 1000);
      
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
    const isCompleted = error.includes('already completed');
    const isInvalid = error.includes('invalid token') || error.includes('not found');

    return (
      <div className="container mx-auto max-w-3xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle className={isExpired || isCompleted ? "text-amber-600" : "text-red-600"}>
              {isExpired ? "Assessment Expired" : 
               isCompleted ? "Assessment Already Completed" :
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
                <p className="text-gray-600">Your feedback has already been submitted for this assessment. Thank you for your participation.</p>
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
            <CardTitle>Assessment Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-green-600">Thank you for completing this assessment. Your feedback has been recorded.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>{assessmentData?.assessment?.title || "360° Assessment"}</CardTitle>
          <CardDescription>
            You are providing feedback for <strong>{assessmentData?.respondent?.assignedToUserName}</strong> as a <strong>{assessmentData?.respondent?.relationship}</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {assessmentData?.assessment?.questions?.map((question: Question, index: number) => (
                <div key={question.id} className="border rounded-lg p-4 mb-6">
                  <div className="mb-2">
                    <p className="font-semibold mb-2">
                      {index + 1}. {question.question}
                    </p>
                    <p className="text-sm text-gray-500 mb-2">
                      Competency: {question.competency}
                    </p>
                  </div>
                  
                  <FormField
                    control={form.control}
                    name={`responses.${index}.rating`}
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel>Rating</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex space-x-1"
                          >
                            <FormItem className="flex items-center space-x-1 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="1" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">1</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-1 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="2" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">2</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-1 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="3" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">3</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-1 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="4" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">4</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-1 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="5" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">5</FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <div className="text-xs text-gray-500 flex justify-between">
                          <span>Not effective</span>
                          <span>Very effective</span>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name={`responses.${index}.comments`}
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
                    {...form.register(`responses.${index}.questionId`)}
                    value={question.id}
                  />
                </div>
              ))}
              
              <div className="pt-4">
                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? <LoadingSpinner size="sm" className="mr-2" /> : null}
                  Submit Assessment
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}