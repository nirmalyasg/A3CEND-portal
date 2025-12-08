import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Brain,
  Target,
  Clock,
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

// Types
interface Dimension {
  id: number;
  frameworkId: number | null;
  name: string;
  description: string | null;
  shortCode: string | null;
  displayOrder: number | null;
  minScore: number | null;
  maxScore: number | null;
  interpretationGuidelines: any | null;
  isActive: boolean;
}

interface ResponseOption {
  label: string;
  value: number;
  description?: string;
}

interface QuestionMapping {
  id: number;
  configId: number;
  questionIndex: number;
  dimensionId: number | null;
  weight: number | null;
  isReverseCoded: boolean | null;
  scenarioContext: string | null;
  responseOptions: { options: ResponseOption[] } | null;
  dimension?: Dimension | null;
}

interface MicroAssessment {
  assessment: {
    id: number;
    title: string;
    description: string;
    questions: {
      id: number;
      question: string;
      type: string;
      options?: string[];
    }[];
  };
  config: {
    id: number;
    title: string;
    selectedFrameworks: number[];
    autoAnalyze: boolean;
  } | null;
  frameworks: {
    id: number;
    name: string;
    description: string;
    category: string;
  }[];
  dimensions?: Dimension[];
  questionMappings?: QuestionMapping[];
}

// Form validation schema
const responseSchema = z.object({
  responses: z.array(
    z.object({
      questionId: z.number(),
      response: z.string().min(1, "Response is required"),
      rating: z.number().optional(),
    })
  ),
});

type ResponseFormData = z.infer<typeof responseSchema>;

// Questions per page for pagination
const QUESTIONS_PER_PAGE = 5;

export default function MicroAssessmentTake() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [currentPage, setCurrentPage] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [completedPages, setCompletedPages] = useState<boolean[]>([]);

  // Fetch SkillPulse assessment data
  const { data: assessmentResponse, isLoading, error } = useQuery<{
    success: boolean;
    data: MicroAssessment;
  }>({
    queryKey: [`/api/micro-assessment/take/${id}`],
    enabled: !!id && !!user,
  });

  const assessmentData = assessmentResponse?.data;

  // Form setup - shouldUnregister: false is critical for pagination
  // Without it, form values are cleared when questions unmount on page change
  const form = useForm<ResponseFormData>({
    resolver: zodResolver(responseSchema),
    defaultValues: {
      responses: [],
    },
    shouldUnregister: false,
  });

  // Initialize form when data loads
  useEffect(() => {
    if (assessmentData?.assessment?.questions) {
      const questions = assessmentData.assessment.questions;
      const initialResponses = questions.map((question) => ({
        questionId: question.id,
        response: "",
        rating: undefined,
      }));
      
      form.reset({ responses: initialResponses });
      
      // Initialize pagination
      const totalPages = Math.ceil(questions.length / QUESTIONS_PER_PAGE);
      setCompletedPages(Array(totalPages).fill(false));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessmentData]);

  // Submit mutation
  const submitMutation = useMutation({
    mutationFn: (data: { assessmentId: number; responses: any[] }) => 
      apiRequest("/api/micro-assessment/responses", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: (response) => {
      setIsCompleted(true);
      toast({
        title: "Assessment Completed!",
        description: response.data?.hasAnalysis 
          ? "Your responses have been analyzed. View your results below."
          : "Your responses have been saved successfully.",
      });
      
      // Navigate to results if analysis is available
      if (response.data?.hasAnalysis && response.data?.analysisId) {
        setTimeout(() => {
          navigate(`/micro-assessment/results/${id}`);
        }, 2000);
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit assessment",
        variant: "destructive",
      });
    },
  });

  // Validate current page
  const validateCurrentPage = (): boolean => {
    if (!assessmentData?.assessment?.questions) return false;
    
    const questions = assessmentData.assessment.questions;
    const startIdx = currentPage * QUESTIONS_PER_PAGE;
    const endIdx = Math.min(startIdx + QUESTIONS_PER_PAGE, questions.length);
    
    const values = form.getValues();
    
    // Check if all questions on current page have responses
    for (let i = startIdx; i < endIdx; i++) {
      const response = values.responses[i];
      if (!response?.response.trim()) {
        toast({
          title: "Incomplete responses",
          description: "Please answer all questions before proceeding.",
          variant: "destructive",
        });
        return false;
      }
    }
    
    // Mark page as completed
    const newCompletedPages = [...completedPages];
    newCompletedPages[currentPage] = true;
    setCompletedPages(newCompletedPages);
    
    return true;
  };

  // Navigation functions
  const handleNextPage = () => {
    if (validateCurrentPage()) {
      const questions = assessmentData?.assessment?.questions || [];
      const totalPages = Math.ceil(questions.length / QUESTIONS_PER_PAGE);
      
      if (currentPage < totalPages - 1) {
        setCurrentPage(currentPage + 1);
      }
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleSubmit = (values: ResponseFormData) => {
    if (!validateCurrentPage() || !assessmentData?.assessment) return;
    
    submitMutation.mutate({
      assessmentId: assessmentData.assessment.id,
      responses: values.responses.filter(r => r.response.trim()),
    });
  };

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <LoadingSpinner size="lg" />
          <span className="ml-2 text-lg">Loading assessment...</span>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (error || !assessmentData) {
    return (
      <ModernDashboardLayout>
        <div className="p-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-red-600">Assessment Not Found</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-4">
                The requested SkillPulse Assessment could not be found or you don't have permission to access it.
              </p>
              <Button onClick={() => navigate("/assessments")}>
                Back to Assessments
              </Button>
            </CardContent>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (isCompleted) {
    return (
      <ModernDashboardLayout>
        <div className="p-8">
          <Card className="max-w-2xl mx-auto">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="h-10 w-10 text-green-600" />
              </div>
              <CardTitle className="text-2xl text-green-600">
                Assessment Completed!
              </CardTitle>
              <CardDescription>
                Thank you for completing the {assessmentData.assessment.title}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              {assessmentData.config?.autoAnalyze ? (
                <div className="space-y-4">
                  <p className="text-gray-600">
                    Your responses are being analyzed using AI-powered psychological frameworks.
                    Results will be available shortly.
                  </p>
                  <div className="flex justify-center space-x-4">
                    <Button 
                      onClick={() => navigate(`/micro-assessment/results/${id}`)}
                      className="bg-teal-600 hover:bg-teal-700"
                    >
                      <Brain className="mr-2 h-4 w-4" />
                      View Analysis Results
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => navigate("/assessments")}
                    >
                      Back to Assessments
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-gray-600">
                    Your responses have been saved successfully.
                  </p>
                  <Button onClick={() => navigate("/assessments")}>
                    Back to Assessments
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  const questions = assessmentData.assessment.questions;
  const totalPages = Math.ceil(questions.length / QUESTIONS_PER_PAGE);
  const startIdx = currentPage * QUESTIONS_PER_PAGE;
  const endIdx = Math.min(startIdx + QUESTIONS_PER_PAGE, questions.length);
  const currentQuestions = questions.slice(startIdx, endIdx);
  const progressPercentage = ((currentPage + 1) / totalPages) * 100;
  const isLastPage = currentPage === totalPages - 1;

  // Helper to get question mapping by question index
  const getQuestionMapping = (questionIndex: number): QuestionMapping | undefined => {
    return assessmentData.questionMappings?.find(m => m.questionIndex === questionIndex);
  };

  // Helper to get dimension for a question
  const getQuestionDimension = (questionIndex: number): Dimension | undefined => {
    const mapping = getQuestionMapping(questionIndex);
    if (mapping?.dimension) return mapping.dimension;
    if (mapping?.dimensionId) {
      return assessmentData.dimensions?.find(d => d.id === mapping.dimensionId);
    }
    return undefined;
  };

  return (
    <ModernDashboardLayout>
      <div className="p-8">
        <div className="max-w-4xl mx-auto">
          {/* Header with Enhanced Instructions */}
          <Card className="mb-6 border-2 border-teal-100">
            <CardHeader className="bg-gradient-to-r from-teal-50 to-blue-50">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl text-gray-900 flex items-center gap-2">
                      <Brain className="h-6 w-6 text-teal-600" />
                      {assessmentData.assessment.title}
                    </CardTitle>
                    <CardDescription className="text-base mt-2">
                      {assessmentData.assessment.description}
                    </CardDescription>
                  </div>
                <div className="text-right">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock className="h-4 w-4" />
                    <span>~{Math.ceil(questions.length * 1.5)} minutes</span>
                  </div>
                  {assessmentData.config?.autoAnalyze && (
                    <Badge className="mt-2 bg-teal-100 text-teal-800">
                      <Target className="mr-1 h-3 w-3" />
                      AI Analysis Enabled
                    </Badge>
                  )}
                </div>
              </div>

              {/* Instructions and Progress */}
              <div className="mt-6 space-y-4">
                <div className="p-4 bg-white border border-teal-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="p-1 bg-teal-100 rounded-full mt-0.5">
                      <svg className="w-4 h-4 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 text-sm">Assessment Instructions</h4>
                      <p className="text-sm text-gray-600 mt-1">
                        Answer honestly based on your typical behavior and preferences. There are no right or wrong answers - this helps us provide personalized insights.
                      </p>
                    </div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Page {currentPage + 1} of {totalPages}
                  </span>
                  <span>Questions {startIdx + 1}-{endIdx} of {questions.length}</span>
                </div>
                <Progress value={progressPercentage} className="h-2" />
              </div>

              {/* Frameworks info */}
              {assessmentData.frameworks.length > 0 && (
                <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm font-medium text-blue-900 mb-2">
                    Analysis Frameworks:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {assessmentData.frameworks.map((framework) => (
                      <Badge key={framework.id} variant="outline" className="text-xs">
                        {framework.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardHeader>

            <CardContent className="pt-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                  {currentQuestions.map((question, pageIndex) => {
                    const fullIndex = startIdx + pageIndex;
                    const questionMapping = getQuestionMapping(fullIndex);
                    const dimension = getQuestionDimension(fullIndex);
                    const scenarioContext = questionMapping?.scenarioContext;
                    const customResponseOptions = questionMapping?.responseOptions?.options;
                    
                    // Debug logging
                    if (pageIndex === 0) {
                      console.log('[MicroAssessment] Question mapping debug:', {
                        fullIndex,
                        hasMapping: !!questionMapping,
                        hasCustomOptions: !!customResponseOptions,
                        optionsCount: customResponseOptions?.length,
                        currentFormValue: form.getValues(`responses.${fullIndex}`)
                      });
                    }
                    
                    return (
                      <div key={question.id} className="border rounded-lg p-6 bg-gray-50">
                        <FormField
                          control={form.control}
                          name={`responses.${fullIndex}.response`}
                          render={({ field }) => (
                            <FormItem>
                              <div className="flex items-start justify-between gap-4 mb-2">
                                <FormLabel className="text-lg font-semibold text-gray-900 flex-1">
                                  {fullIndex + 1}. {question.question}
                                </FormLabel>
                                {dimension && (
                                  <Badge 
                                    variant="outline" 
                                    className="shrink-0 bg-purple-50 text-purple-700 border-purple-200"
                                    data-testid={`dimension-badge-${fullIndex}`}
                                  >
                                    {dimension.shortCode || dimension.name}
                                  </Badge>
                                )}
                              </div>
                              
                              {scenarioContext && (
                                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                  <p className="text-sm text-blue-800 italic">
                                    <span className="font-medium">Scenario:</span> {scenarioContext}
                                  </p>
                                </div>
                              )}
                              
                              {customResponseOptions && customResponseOptions.length > 0 ? (
                                <FormControl>
                                  <RadioGroup
                                    onValueChange={(selectedLabel) => {
                                      console.log('[MicroAssessment] RadioGroup changed:', { fullIndex, selectedLabel });
                                      const selectedOption = customResponseOptions.find((o: any) => o.label === selectedLabel);
                                      console.log('[MicroAssessment] Found option:', selectedOption);
                                      field.onChange(selectedLabel);
                                      if (selectedOption) {
                                        form.setValue(`responses.${fullIndex}.rating`, selectedOption.value);
                                      }
                                      console.log('[MicroAssessment] Form state after:', form.getValues(`responses.${fullIndex}`));
                                    }}
                                    value={field.value || ""}
                                    className="mt-4"
                                  >
                                    <div className="grid gap-3 grid-cols-1">
                                      {customResponseOptions.map((option: any, optionIndex: number) => (
                                        <label 
                                          key={`${question.id}-${optionIndex}`} 
                                          htmlFor={`q${question.id}-opt${optionIndex}`}
                                          className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-white transition-colors cursor-pointer"
                                          data-testid={`response-option-${fullIndex}-${optionIndex}`}
                                        >
                                          <RadioGroupItem 
                                            value={option.label} 
                                            id={`q${question.id}-opt${optionIndex}`}
                                            className="mt-1"
                                          />
                                          <span className="text-sm font-medium flex-1">
                                            <span className="font-bold">{option.label}:</span> {option.description || option.label}
                                          </span>
                                        </label>
                                      ))}
                                    </div>
                                  </RadioGroup>
                                </FormControl>
                              ) : (question.type === "multiple-choice" || question.type === "likert" || question.type === "likert-scale") && question.options && question.options.length > 0 ? (
                                <FormControl>
                                  <RadioGroup
                                    onValueChange={field.onChange}
                                    value={field.value}
                                    className="mt-4"
                                  >
                                    <div className={`grid gap-3 ${question.options.length <= 5 ? 'grid-cols-1 md:grid-cols-' + question.options.length : 'grid-cols-1 md:grid-cols-2'}`}>
                                      {question.options.map((option, optionIndex) => (
                                        <div key={optionIndex} className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-white transition-colors">
                                          <RadioGroupItem value={option} id={`${question.id}-${optionIndex}`} />
                                          <label 
                                            htmlFor={`${question.id}-${optionIndex}`}
                                            className="text-sm font-medium cursor-pointer flex-1"
                                          >
                                            {option}
                                          </label>
                                        </div>
                                      ))}
                                    </div>
                                  </RadioGroup>
                                </FormControl>
                              ) : question.type === "scale" || question.type === "true-false" ? (
                                <FormControl>
                                  <div className="mt-4">
                                    <div className="flex justify-between items-center mb-2">
                                      <span className="text-sm text-gray-600">Strongly Disagree</span>
                                      <span className="text-sm text-gray-600">Strongly Agree</span>
                                    </div>
                                    <RadioGroup
                                      onValueChange={field.onChange}
                                      value={field.value}
                                      className="flex justify-between"
                                    >
                                      {[1, 2, 3, 4, 5].map((rating) => (
                                        <div key={rating} className="flex flex-col items-center">
                                          <RadioGroupItem value={rating.toString()} id={`${question.id}-${rating}`} />
                                          <label 
                                            htmlFor={`${question.id}-${rating}`}
                                            className="text-sm mt-1 cursor-pointer"
                                          >
                                            {rating}
                                          </label>
                                        </div>
                                      ))}
                                    </RadioGroup>
                                  </div>
                                </FormControl>
                              ) : (
                                <FormControl>
                                  <Textarea
                                    {...field}
                                    placeholder="Please provide your response..."
                                    rows={4}
                                    className="mt-4"
                                  />
                                </FormControl>
                              )}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    );
                  })}

                  {/* Navigation */}
                  <div className="flex justify-between items-center pt-6">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handlePrevPage}
                      disabled={currentPage === 0}
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Previous
                    </Button>

                    <div className="flex space-x-2">
                      {Array.from({ length: totalPages }).map((_, index) => (
                        <div
                          key={index}
                          className={`w-3 h-3 rounded-full ${
                            index === currentPage
                              ? "bg-teal-600"
                              : completedPages[index]
                              ? "bg-green-500"
                              : "bg-gray-300"
                          }`}
                        />
                      ))}
                    </div>

                    {isLastPage ? (
                      <Button
                        type="submit"
                        disabled={submitMutation.isPending}
                        className="bg-teal-600 hover:bg-teal-700"
                      >
                        {submitMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Submitting...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Complete Assessment
                          </>
                        )}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        onClick={handleNextPage}
                        className="bg-teal-600 hover:bg-teal-700"
                      >
                        Next
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}