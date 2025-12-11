import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import ReactMarkdown from "react-markdown";
import { apiRequest, queryClient } from "@/lib/queryClient";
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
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
  BarChart3,
  TrendingUp,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Eye,
  RefreshCw,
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

interface DimensionScore {
  dimensionId: number;
  dimensionName: string;
  rawScore: number;
  normalizedScore: number;
  interpretation: "low" | "medium" | "high";
  questionsAnswered: number;
}

interface ExistingResult {
  id: number;
  dimensionScores: DimensionScore[] | null;
  overallScore: number | null;
  responseData: {
    questionIndex: number;
    response: string | number;
    dimensionId?: number;
    scoreValue?: number;
  }[] | null;
  completedAt: string | null;
}

interface ExistingAiOutput {
  id: number;
  analysisResult: string | object | null;
  insightsSummary: string | null;
  strengths: string[] | null;
  growthAreas: string[] | null;
  recommendations: string[] | null;
  processingStatus: string;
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
    evaluationModel?: {
      scoringMode?: string;
      frameworkId?: number;
    } | null;
  } | null;
  frameworks: {
    id: number;
    name: string;
    description: string;
    category: string;
  }[];
  dimensions?: Dimension[];
  questionMappings?: QuestionMapping[];
  existingResult?: ExistingResult | null;
  existingAiOutput?: ExistingAiOutput | null;
  isCompleted?: boolean;
}

interface ResponseData {
  questionId: number;
  response: string;
  rating?: number;
}

// Questions per page for pagination
const QUESTIONS_PER_PAGE = 5;

export default function MicroAssessmentTake() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isRetake = searchParams.get('retake') === 'true';
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [currentPage, setCurrentPage] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [completedPages, setCompletedPages] = useState<boolean[]>([]);
  
  // Use local state for responses - this persists across page changes
  const [responses, setResponses] = useState<ResponseData[]>([]);
  // Track if we've loaded existing responses to prevent re-initialization issues
  const [hasLoadedExistingResponses, setHasLoadedExistingResponses] = useState(isRetake);

  // Fetch SkillPulse assessment data
  const { data: assessmentResponse, isLoading, error } = useQuery<{
    success: boolean;
    data: MicroAssessment;
  }>({
    queryKey: [`/api/micro-assessment/take/${id}`],
    enabled: !!id && !!user,
  });

  const assessmentData = assessmentResponse?.data;

  // Track if retake initialization is done
  const [retakeInitialized, setRetakeInitialized] = useState(false);

  // Initialize responses when data loads - including existing responses for completed assessments
  useEffect(() => {
    if (!assessmentData?.assessment?.questions) return;
    
    const questions = assessmentData.assessment.questions;
    const existingResponseData = assessmentData.existingResult?.responseData;
    
    // If retake mode, initialize fresh responses
    if (isRetake && !retakeInitialized) {
      console.log("[MicroAssessment] Retake mode - initializing fresh responses for", questions.length, "questions");
      
      const initialResponses = questions.map((question, index) => ({
        questionId: question.id !== undefined ? question.id : index,
        response: "",
        rating: undefined,
      }));
      
      setResponses(initialResponses);
      setRetakeInitialized(true);
      setIsCompleted(false);
      
      // Initialize pagination
      const totalPages = Math.ceil(questions.length / QUESTIONS_PER_PAGE);
      setCompletedPages(Array(totalPages).fill(false));
      return;
    }
    
    // If we have existing responses from a completed assessment and haven't loaded them yet
    if (existingResponseData && existingResponseData.length > 0 && !hasLoadedExistingResponses) {
      console.log("[MicroAssessment] Loading existing responses:", existingResponseData.length);
      
      // Pre-fill with existing responses
      // Use question.id if defined, otherwise fall back to the index (consistent with backend normalization)
      const initialResponses = questions.map((question, index) => {
        const existingResponse = existingResponseData.find(r => r.questionIndex === index);
        if (existingResponse) {
          console.log(`[MicroAssessment] Found existing response for question ${index}:`, existingResponse.response);
        }
        return {
          questionId: question.id !== undefined ? question.id : index,
          response: existingResponse ? String(existingResponse.response) : "",
          rating: existingResponse?.scoreValue,
        };
      });
      
      setResponses(initialResponses);
      setHasLoadedExistingResponses(true);
      
      // Mark as completed if we have existing data
      if (assessmentData.isCompleted) {
        setIsCompleted(true);
      }
      
      // Initialize pagination
      const totalPages = Math.ceil(questions.length / QUESTIONS_PER_PAGE);
      setCompletedPages(Array(totalPages).fill(true));
    } 
    // Only initialize empty responses if we haven't set any responses yet
    else if (responses.length === 0 && !hasLoadedExistingResponses) {
      console.log("[MicroAssessment] Initializing empty responses for", questions.length, "questions");
      
      // Initialize empty responses
      // Use question.id if defined, otherwise fall back to the index (consistent with backend normalization)
      const initialResponses = questions.map((question, index) => ({
        questionId: question.id !== undefined ? question.id : index,
        response: "",
        rating: undefined,
      }));
      
      setResponses(initialResponses);
      
      // Initialize pagination
      const totalPages = Math.ceil(questions.length / QUESTIONS_PER_PAGE);
      setCompletedPages(Array(totalPages).fill(false));
    }
  }, [assessmentData, hasLoadedExistingResponses, responses.length, isRetake, retakeInitialized]);

  // Update a single response - defensive to handle uninitialized state
  const updateResponse = useCallback((index: number, response: string, rating?: number, questionId?: number) => {
    setResponses(prev => {
      // If responses array is not initialized yet, don't update
      if (prev.length === 0 || index >= prev.length) {
        // If we have a questionId, create the entry
        if (questionId !== undefined) {
          const newResponses = [...prev];
          while (newResponses.length <= index) {
            newResponses.push({ questionId: 0, response: "", rating: undefined });
          }
          newResponses[index] = { questionId, response, rating };
          return newResponses;
        }
        return prev;
      }
      
      const newResponses = [...prev];
      const existingEntry = newResponses[index] || { questionId: 0, response: "", rating: undefined };
      newResponses[index] = {
        questionId: questionId !== undefined ? questionId : existingEntry.questionId,
        response,
        rating: rating !== undefined ? rating : existingEntry.rating,
      };
      return newResponses;
    });
  }, []);

  // Submit mutation
  const submitMutation = useMutation({
    mutationFn: (data: { assessmentId: number; responses: ResponseData[] }) => 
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
    
    // Check if all questions on current page have responses
    for (let i = startIdx; i < endIdx; i++) {
      const response = responses[i];
      if (!response?.response?.trim()) {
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

  const handleSubmit = () => {
    if (!validateCurrentPage() || !assessmentData?.assessment) return;
    
    const questions = assessmentData.assessment.questions;
    
    // Ensure each response has the correct questionId from the questions array
    // Note: Use explicit undefined checks since questionId can be 0 (first question index)
    // Also include questionIndex as a fallback for backend processing
    const validResponses = responses
      .map((r, index) => {
        // Priority: question's real ID, then stored questionId, then index as fallback
        const questionId = questions[index]?.id !== undefined ? questions[index].id : (r.questionId !== undefined ? r.questionId : index);
        return {
          questionId,
          questionIndex: index,
          response: r.response,
          rating: r.rating,
        };
      })
      .filter(r => r.response?.trim() && r.questionId !== undefined && r.questionId !== null);
    
    submitMutation.mutate({
      assessmentId: assessmentData.assessment.id,
      responses: validResponses,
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

  // Helper function to get interpretation style for dimension scores
  const getInterpretationStyle = (interpretation: "low" | "medium" | "high") => {
    switch (interpretation) {
      case "high":
        return { bg: "bg-green-100", text: "text-green-700", bar: "bg-green-500" };
      case "medium":
        return { bg: "bg-yellow-100", text: "text-yellow-700", bar: "bg-yellow-500" };
      case "low":
        return { bg: "bg-red-100", text: "text-red-700", bar: "bg-red-500" };
    }
  };

  if (isCompleted) {
    const existingResult = assessmentData.existingResult;
    const existingAiOutput = assessmentData.existingAiOutput;
    const dimensionScores = existingResult?.dimensionScores || [];
    const overallScore = existingResult?.overallScore;

    const replacePlaceholders = (text: string): string => {
      if (!text) return text;
      
      const userName = user?.firstName || user?.fullName || user?.email?.split('@')[0] || 'the user';
      
      let result = text;
      
      result = result.replace(/\{\{userName\}\}/gi, userName);
      result = result.replace(/\{userName\}/gi, userName);
      result = result.replace(/\{\{username\}\}/gi, userName);
      result = result.replace(/\{username\}/gi, userName);
      
      const highScores = dimensionScores.filter(d => d.interpretation === 'high' || d.normalizedScore >= 70);
      const lowScores = dimensionScores.filter(d => d.interpretation === 'low' || d.normalizedScore < 50);
      const allDimensions = dimensionScores.map(d => d.dimensionName);
      
      let strengthIndex = 0;
      let developmentIndex = 0;
      let generalIndex = 0;
      
      const lines = result.split('\n');
      const processedLines = lines.map(line => {
        const isStrengthLine = /strength|high|strong|excels|positive/i.test(line);
        const isDevelopmentLine = /development|growth|improvement|challenge|weakness|low|below/i.test(line);
        
        return line.replace(/\[Trait Name\]\*?\*?:?/gi, () => {
          let dimensionName = 'This dimension';
          
          if (isStrengthLine && highScores.length > 0) {
            dimensionName = highScores[strengthIndex % highScores.length]?.dimensionName || 'This dimension';
            strengthIndex++;
          } else if (isDevelopmentLine && lowScores.length > 0) {
            dimensionName = lowScores[developmentIndex % lowScores.length]?.dimensionName || 'This dimension';
            developmentIndex++;
          } else if (allDimensions.length > 0) {
            dimensionName = allDimensions[generalIndex % allDimensions.length] || 'This dimension';
            generalIndex++;
          }
          
          return dimensionName + ':';
        });
      });
      
      result = processedLines.join('\n');
      result = result.replace(/\[trait-specific behavior\]/gi, 'performance in this area');
      
      return result;
    };

    return (
      <ModernDashboardLayout>
        <div className="p-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Header */}
            <Card className="border-2 border-green-200">
              <CardHeader className="text-center bg-gradient-to-r from-green-50 to-teal-50">
                <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle className="h-10 w-10 text-green-600" />
                </div>
                <CardTitle className="text-2xl text-green-600">
                  Assessment Completed!
                </CardTitle>
                <CardDescription>
                  {assessmentData.assessment.title}
                </CardDescription>
                {existingResult?.completedAt && (
                  <p className="text-sm text-gray-500 mt-2">
                    Completed on {new Date(existingResult.completedAt).toLocaleDateString()}
                  </p>
                )}
              </CardHeader>
            </Card>

            {/* Action Buttons - At Top */}
            <div className="flex justify-center gap-4">
              <Button 
                onClick={() => navigate(`/micro-assessment/results/${id}`)}
                className="bg-teal-600 hover:bg-teal-700"
                data-testid="button-view-full-results"
              >
                <Eye className="mr-2 h-4 w-4" />
                View Full Results
              </Button>
              <Button 
                variant="secondary"
                onClick={() => {
                  setIsCompleted(false);
                  setResponses([]);
                  setHasLoadedExistingResponses(true);
                  setCurrentPage(0);
                  const totalPages = Math.ceil(assessmentData.assessment.questions.length / QUESTIONS_PER_PAGE);
                  setCompletedPages(Array(totalPages).fill(false));
                  const initialResponses = assessmentData.assessment.questions.map((question, index) => ({
                    questionId: question.id !== undefined ? question.id : index,
                    response: "",
                    rating: undefined,
                  }));
                  setResponses(initialResponses);
                }}
                data-testid="button-retake-assessment"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Retake Assessment
              </Button>
              <Button 
                variant="outline" 
                onClick={() => navigate("/assessments")}
                data-testid="button-back-to-assessments"
              >
                Back to Assessments
              </Button>
            </div>

            {/* Overall Score - Hide for style-preference assessments where percentage scoring doesn't apply */}
            {overallScore !== null && overallScore !== undefined && overallScore > 0 && 
             assessmentData.config?.evaluationModel?.scoringMode !== 'style_preference' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-teal-600" />
                    Overall Score
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <div className="text-4xl font-bold text-teal-600">
                      {Math.round(overallScore)}%
                    </div>
                    <Progress value={overallScore} className="flex-1 h-4" />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Dimension Scores */}
            {dimensionScores.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5 text-purple-600" />
                    Dimension Scores
                  </CardTitle>
                  <CardDescription>
                    Your scores across different assessment dimensions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {dimensionScores.map((score) => {
                      const style = getInterpretationStyle(score.interpretation);
                      return (
                        <div key={score.dimensionId} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="font-medium">{score.dimensionName}</span>
                            <div className="flex items-center gap-2">
                              <Badge className={`${style.bg} ${style.text}`}>
                                {score.interpretation.toUpperCase()}
                              </Badge>
                              <span className="text-sm font-semibold">
                                {Math.round(score.normalizedScore)}%
                              </span>
                            </div>
                          </div>
                          <Progress 
                            value={score.normalizedScore} 
                            className="h-2"
                          />
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* AI Analysis Summary */}
            {existingAiOutput && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5 text-blue-600" />
                    AI Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {existingAiOutput.insightsSummary && (
                    <div>
                      <h4 className="font-medium text-gray-700 mb-2">Summary</h4>
                      <div className="prose prose-sm max-w-none text-gray-600">
                        <ReactMarkdown>{replacePlaceholders(existingAiOutput.insightsSummary)}</ReactMarkdown>
                      </div>
                    </div>
                  )}
                  
                  {existingAiOutput.strengths && Array.isArray(existingAiOutput.strengths) && existingAiOutput.strengths.length > 0 && (
                    <div>
                      <h4 className="font-medium text-green-700 mb-2">Strengths</h4>
                      <ul className="list-disc list-inside space-y-1">
                        {existingAiOutput.strengths.map((s: string, i: number) => (
                          <li key={i} className="text-gray-600">{replacePlaceholders(s)}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {existingAiOutput.growthAreas && Array.isArray(existingAiOutput.growthAreas) && existingAiOutput.growthAreas.length > 0 && (
                    <div>
                      <h4 className="font-medium text-orange-700 mb-2">Growth Areas</h4>
                      <ul className="list-disc list-inside space-y-1">
                        {existingAiOutput.growthAreas.map((g: string, i: number) => (
                          <li key={i} className="text-gray-600">{replacePlaceholders(g)}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {existingAiOutput.recommendations && Array.isArray(existingAiOutput.recommendations) && existingAiOutput.recommendations.length > 0 && (
                    <div>
                      <h4 className="font-medium text-blue-700 mb-2">Recommendations</h4>
                      <ul className="list-disc list-inside space-y-1">
                        {existingAiOutput.recommendations.map((r: string, i: number) => (
                          <li key={i} className="text-gray-600">{replacePlaceholders(r)}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {/* Fallback: Show raw analysis result if no structured data */}
                  {existingAiOutput.analysisResult && 
                   !existingAiOutput.insightsSummary && 
                   (!existingAiOutput.strengths || !Array.isArray(existingAiOutput.strengths) || existingAiOutput.strengths.length === 0) && (
                    <div className="prose prose-sm max-w-none text-gray-700">
                      <ReactMarkdown>
                        {replacePlaceholders(typeof existingAiOutput.analysisResult === 'string' 
                          ? existingAiOutput.analysisResult.replace(/\\n/g, '\n').replace(/^"|"$/g, '')
                          : JSON.stringify(existingAiOutput.analysisResult, null, 2))}
                      </ReactMarkdown>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Your Responses */}
            {responses.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Your Responses</CardTitle>
                  <CardDescription>
                    Review your answers from this assessment
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {assessmentData.assessment.questions.map((question, index) => (
                      <div key={question.id} className="border rounded-lg p-4 bg-gray-50">
                        <p className="font-medium text-gray-900 mb-2">
                          {index + 1}. {question.question}
                        </p>
                        <p className="text-teal-700 font-medium">
                          Answer: {responses[index]?.response || "No response"}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  const questions = assessmentData.assessment.questions;
  const totalPages = Math.ceil(questions.length / QUESTIONS_PER_PAGE);
  const startIdx = currentPage * QUESTIONS_PER_PAGE;
  const endIdx = Math.min(startIdx + QUESTIONS_PER_PAGE, questions.length);
  const progressPercentage = ((currentPage + 1) / totalPages) * 100;
  const isLastPage = currentPage === totalPages - 1;
  
  // Gate: Don't allow interaction until responses are fully initialized
  const isResponsesReady = responses.length === questions.length;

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

  // Render a single question
  const renderQuestion = (question: any, fullIndex: number) => {
    const questionMapping = getQuestionMapping(fullIndex);
    const dimension = getQuestionDimension(fullIndex);
    const scenarioContext = questionMapping?.scenarioContext;
    const customResponseOptions = questionMapping?.responseOptions?.options;
    const currentValue = responses[fullIndex]?.response || "";

    return (
      <div key={question.id} className="border rounded-lg p-6 bg-gray-50">
        <div className="flex items-start justify-between gap-4 mb-2">
          <label className="text-lg font-semibold text-gray-900 flex-1">
            {fullIndex + 1}. {question.question}
          </label>
        </div>
        
        {scenarioContext && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800 italic">
              <span className="font-medium">Scenario:</span> {scenarioContext}
            </p>
          </div>
        )}
        
        {customResponseOptions && customResponseOptions.length > 0 ? (
          <RadioGroup
            onValueChange={(selectedLabel) => {
              if (!isResponsesReady) return;
              const selectedOption = customResponseOptions.find((o: any) => o.label === selectedLabel);
              updateResponse(fullIndex, selectedLabel, selectedOption?.value, question.id);
            }}
            value={currentValue}
            className="mt-4"
          >
            <div className="grid gap-3 grid-cols-1">
              {customResponseOptions.map((option: any, optionIndex: number) => (
                <label 
                  key={`${question.id}-${optionIndex}`} 
                  htmlFor={`q${question.id}-opt${optionIndex}`}
                  className={`flex items-start space-x-3 p-4 border rounded-lg hover:bg-white transition-colors cursor-pointer ${
                    currentValue === option.label ? 'border-teal-500 bg-teal-50' : ''
                  }`}
                  data-testid={`response-option-${fullIndex}-${optionIndex}`}
                >
                  <RadioGroupItem 
                    value={option.label} 
                    id={`q${question.id}-opt${optionIndex}`}
                    className="mt-1"
                  />
                  <span className="text-sm font-medium flex-1">
                    {option.description ? (
                      <><span className="font-bold">{option.label}:</span> {option.description}</>
                    ) : (
                      option.label
                    )}
                  </span>
                </label>
              ))}
            </div>
          </RadioGroup>
        ) : (question.type === "multiple-choice" || question.type === "likert" || question.type === "likert-scale") && question.options && question.options.length > 0 ? (
          <RadioGroup
            onValueChange={(value) => {
              if (!isResponsesReady) return;
              updateResponse(fullIndex, value, undefined, question.id);
            }}
            value={currentValue}
            className="mt-4"
          >
            <div className={`grid gap-3 ${question.options.length <= 5 ? 'grid-cols-1 md:grid-cols-' + question.options.length : 'grid-cols-1 md:grid-cols-2'}`}>
              {question.options.map((option: string, optionIndex: number) => (
                <div 
                  key={optionIndex} 
                  className={`flex items-center space-x-2 p-3 border rounded-lg hover:bg-white transition-colors ${
                    currentValue === option ? 'border-teal-500 bg-teal-50' : ''
                  }`}
                >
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
        ) : question.type === "scale" || question.type === "true-false" ? (
          <div className="mt-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">Strongly Disagree</span>
              <span className="text-sm text-gray-600">Strongly Agree</span>
            </div>
            <RadioGroup
              onValueChange={(value) => {
                if (!isResponsesReady) return;
                updateResponse(fullIndex, value, undefined, question.id);
              }}
              value={currentValue}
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
        ) : (
          <Textarea
            value={currentValue}
            onChange={(e) => {
              if (!isResponsesReady) return;
              updateResponse(fullIndex, e.target.value, undefined, question.id);
            }}
            placeholder="Please provide your response..."
            rows={4}
            className="mt-4"
          />
        )}
      </div>
    );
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
              {!isResponsesReady ? (
                <div className="flex justify-center items-center py-12">
                  <LoadingSpinner size="lg" />
                  <span className="ml-2 text-lg">Preparing questions...</span>
                </div>
              ) : (
              <div className="space-y-6">
                {/* Render all questions but only show current page */}
                {questions.map((question, index) => {
                  const pageForQuestion = Math.floor(index / QUESTIONS_PER_PAGE);
                  const isVisible = pageForQuestion === currentPage;
                  
                  return (
                    <div 
                      key={question.id} 
                      style={{ display: isVisible ? 'block' : 'none' }}
                    >
                      {renderQuestion(question, index)}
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
                      type="button"
                      onClick={handleSubmit}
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
              </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
