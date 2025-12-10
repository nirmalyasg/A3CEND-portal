import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  Brain,
  Target,
  TrendingUp,
  Users,
  ArrowLeft,
  FileText,
  Calendar,
  CheckCircle,
  BarChart3,
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import ReactMarkdown from "react-markdown";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

// Types
interface DimensionScore {
  dimensionId: number;
  dimensionName: string;
  rawScore: number;
  normalizedScore: number;
  interpretation: "low" | "medium" | "high";
  questionsAnswered: number;
}

interface DimensionResult {
  dimensionScores: DimensionScore[];
  overallScore: number;
  completedAt: string;
}

interface MicroAssessmentResults {
  assessment: {
    id: number;
    title: string;
    description: string;
  };
  config: {
    id: number;
    title: string;
    selectedFrameworks: number[];
    autoAnalyze: boolean;
    evaluationModel?: {
      scoringMode?: string;
      frameworkId?: number;
    };
  };
  analysis: {
    id: number;
    analysisResult: any;
    insightsSummary: string | null;
    llmModel: string | null;
    confidenceScore: number | null;
    processingStatus: string;
    createdAt: string;
    strengths: any;
    growthAreas: any;
    recommendations: any;
  };
  dimensionResult: DimensionResult | null;
  generatedAt: string;
}

export default function MicroAssessmentResults() {
  const { assessmentId } = useParams<{ assessmentId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Fetch assessment results
  const { data: resultsResponse, isLoading, error } = useQuery<{
    success: boolean;
    data: MicroAssessmentResults;
  }>({
    queryKey: [`/api/micro-assessment/results/${assessmentId}`],
    enabled: !!assessmentId && !!user,
  });

  const resultsData = resultsResponse?.data;

  // Parse the analysis content for better display
  const parseAnalysisContent = (content: string) => {
    // Try to extract structured sections from the AI response
    const sections = {
      summary: "",
      strengths: [] as string[],
      growthAreas: [] as string[],
      recommendations: [] as string[],
      frameworks: [] as string[],
    };

    if (!content) return sections;

    // Split content into sections based on common patterns
    const lines = content.split('\n').filter(line => line.trim());
    let currentSection = '';
    
    lines.forEach(line => {
      const lowerLine = line.toLowerCase().trim();
      
      if (lowerLine.includes('summary') || lowerLine.includes('overall')) {
        currentSection = 'summary';
      } else if (lowerLine.includes('strength') || lowerLine.includes('positive')) {
        currentSection = 'strengths';
      } else if (lowerLine.includes('growth') || lowerLine.includes('improvement') || lowerLine.includes('development')) {
        currentSection = 'growthAreas';
      } else if (lowerLine.includes('recommendation') || lowerLine.includes('suggestion')) {
        currentSection = 'recommendations';
      } else if (lowerLine.includes('framework') || lowerLine.includes('analysis')) {
        currentSection = 'frameworks';
      } else if (line.trim() && !line.startsWith('#') && !line.startsWith('**')) {
        // This is content, add to appropriate section
        if (currentSection === 'summary' && !sections.summary) {
          sections.summary = line.trim();
        } else if (currentSection === 'strengths' && line.includes('•') || line.includes('-') || line.includes('1.')) {
          sections.strengths.push(line.replace(/^[•\-\d\.\s]+/, '').trim());
        } else if (currentSection === 'growthAreas' && (line.includes('•') || line.includes('-') || line.includes('1.'))) {
          sections.growthAreas.push(line.replace(/^[•\-\d\.\s]+/, '').trim());
        } else if (currentSection === 'recommendations' && (line.includes('•') || line.includes('-') || line.includes('1.'))) {
          sections.recommendations.push(line.replace(/^[•\-\d\.\s]+/, '').trim());
        } else if (currentSection === 'frameworks' && line.trim()) {
          sections.frameworks.push(line.trim());
        }
      }
    });

    // If no structured content found, put everything in summary
    if (!sections.summary && !sections.strengths.length && !sections.growthAreas.length) {
      sections.summary = content.substring(0, 500) + (content.length > 500 ? '...' : '');
    }

    return sections;
  };

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <LoadingSpinner size="lg" />
          <span className="ml-2 text-lg">Loading analysis results...</span>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (error || !resultsData) {
    return (
      <ModernDashboardLayout>
        <div className="p-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-red-600">Results Not Found</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-4">
                The analysis results for this assessment could not be found or are still being processed.
              </p>
              <div className="space-x-4">
                <Button onClick={() => navigate("/assessments")}>
                  Back to Assessments
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => window.location.reload()}
                >
                  Refresh Results
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  // Extract the raw analysis text from the analysisResult field
  const getAnalysisText = () => {
    const result = resultsData.analysis.analysisResult;
    if (!result) return resultsData.analysis.insightsSummary || "";
    if (typeof result === "string") return result;
    if (typeof result === "object") {
      // analysisResult might be a JSON object with the analysis inside
      if (result.overallProfile) return result.overallProfile;
      return JSON.stringify(result, null, 2);
    }
    return "";
  };
  
  const analysisContent = parseAnalysisContent(getAnalysisText());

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

  return (
    <ModernDashboardLayout>
      <div className="p-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <Button 
              variant="ghost" 
              onClick={() => navigate("/assessments")}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Assessments
            </Button>
            
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                  <Brain className="h-8 w-8 text-teal-600" />
                  Analysis Results
                </h1>
                <p className="text-gray-600 mt-2">
                  AI-powered psychological assessment analysis for "{resultsData.assessment.title}"
                </p>
              </div>
              <div className="text-right">
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="mr-1 h-3 w-3" />
                  {resultsData.analysis.processingStatus}
                </Badge>
                <p className="text-sm text-gray-500 mt-2">
                  <Calendar className="inline mr-1 h-3 w-3" />
                  {new Date(resultsData.analysis.createdAt).toLocaleDateString()} at{' '}
                  {new Date(resultsData.analysis.createdAt).toLocaleTimeString()}
                </p>
              </div>
            </div>
          </div>

          {/* Dimension Scores Section */}
          {resultsData.dimensionResult && resultsData.dimensionResult.dimensionScores.length > 0 && (
            <Card className="mb-6" data-testid="card-dimension-scores">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-purple-600" />
                  {resultsData.config?.evaluationModel?.scoringMode === 'style_preference' 
                    ? 'Collaboration Style Profile' 
                    : 'Dimension Scores'}
                </CardTitle>
                <CardDescription>
                  {resultsData.config?.evaluationModel?.scoringMode === 'style_preference'
                    ? 'Your collaboration tendencies across the 5 Dysfunctions framework'
                    : 'Your performance across key psychological dimensions'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Only show Overall Score for non-style-preference assessments */}
                {resultsData.config?.evaluationModel?.scoringMode !== 'style_preference' && 
                 (resultsData.dimensionResult.overallScore ?? 0) > 0 && (
                  <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-teal-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Overall Score</p>
                        <p className="text-3xl font-bold text-purple-700" data-testid="text-overall-score">
                          {(resultsData.dimensionResult.overallScore ?? 0).toFixed(1)}%
                        </p>
                      </div>
                      <div className="w-24 h-24 relative" data-testid="chart-overall-progress">
                        <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                          <circle
                            cx="50"
                            cy="50"
                            r="40"
                            stroke="#e5e7eb"
                            strokeWidth="8"
                            fill="none"
                          />
                          <circle
                            cx="50"
                            cy="50"
                            r="40"
                            stroke="#7c3aed"
                            strokeWidth="8"
                            fill="none"
                            strokeLinecap="round"
                            strokeDasharray={`${(resultsData.dimensionResult.overallScore ?? 0) * 2.51} 251`}
                          />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-lg font-semibold text-purple-700">
                          {Math.round(resultsData.dimensionResult.overallScore ?? 0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Radar Chart for Visual Representation */}
                {resultsData.dimensionResult.dimensionScores.length >= 3 && (
                  <div className="mb-6">
                    <ResponsiveContainer width="100%" height={300}>
                      <RadarChart 
                        data={resultsData.dimensionResult.dimensionScores.map(d => ({
                          dimension: d.dimensionName.replace(' Style', '').substring(0, 12),
                          score: d.normalizedScore,
                          fullScore: 100,
                        }))}
                      >
                        <PolarGrid />
                        <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                        <Radar
                          name="Your Profile"
                          dataKey="score"
                          stroke="#0d9488"
                          fill="#0d9488"
                          fillOpacity={0.5}
                        />
                        <Tooltip />
                        <Legend />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Bar Chart for Dimension Comparison */}
                <div className="mb-6">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart 
                      data={resultsData.dimensionResult.dimensionScores.map(d => ({
                        name: d.dimensionName.replace(' Style', '').substring(0, 15),
                        score: d.normalizedScore,
                      }))}
                      layout="vertical"
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" domain={[0, 100]} />
                      <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                      <Bar dataKey="score" fill="#0d9488" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {resultsData.dimensionResult.dimensionScores.map((dimension) => {
                    const style = getInterpretationStyle(dimension.interpretation);
                    const normalizedScore = dimension.normalizedScore ?? 0;
                    const rawScore = dimension.rawScore ?? 0;
                    return (
                      <div
                        key={dimension.dimensionId}
                        className={`p-4 rounded-lg border ${style.bg}`}
                        data-testid={`card-dimension-${dimension.dimensionId}`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-gray-900" data-testid={`text-dimension-name-${dimension.dimensionId}`}>
                            {dimension.dimensionName}
                          </h4>
                          <Badge className={`${style.bg} ${style.text} capitalize`} data-testid={`badge-interpretation-${dimension.dimensionId}`}>
                            {dimension.interpretation}
                          </Badge>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${style.bar} transition-all duration-500`}
                                style={{ width: `${normalizedScore}%` }}
                              />
                            </div>
                            <span className="text-sm font-semibold text-gray-700 min-w-[3rem] text-right" data-testid={`text-normalized-score-${dimension.dimensionId}`}>
                              {normalizedScore.toFixed(1)}%
                            </span>
                          </div>
                          <div className="flex justify-between text-xs text-gray-500">
                            <span data-testid={`text-raw-score-${dimension.dimensionId}`}>Raw: {rawScore.toFixed(2)}</span>
                            <span data-testid={`text-questions-count-${dimension.dimensionId}`}>{dimension.questionsAnswered ?? 0} questions</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Analysis Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Summary */}
              {analysisContent.summary && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-teal-600" />
                      Overall Assessment Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700 leading-relaxed">
                      {analysisContent.summary}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Strengths */}
              {analysisContent.strengths.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-green-700">
                      <TrendingUp className="h-5 w-5" />
                      Key Strengths
                    </CardTitle>
                    <CardDescription>
                      Positive attributes and capabilities identified
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {analysisContent.strengths.map((strength, index) => (
                        <li key={index} className="flex items-start gap-3">
                          <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                          <span className="text-gray-700">{strength}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Growth Areas */}
              {analysisContent.growthAreas.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-blue-700">
                      <Target className="h-5 w-5" />
                      Development Areas
                    </CardTitle>
                    <CardDescription>
                      Opportunities for growth and improvement
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {analysisContent.growthAreas.map((area, index) => (
                        <li key={index} className="flex items-start gap-3">
                          <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                          <span className="text-gray-700">{area}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Recommendations */}
              {analysisContent.recommendations.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-purple-700">
                      <Users className="h-5 w-5" />
                      Actionable Recommendations
                    </CardTitle>
                    <CardDescription>
                      Specific steps for development and growth
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {analysisContent.recommendations.map((recommendation, index) => (
                        <li key={index} className="flex items-start gap-3">
                          <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0" />
                          <span className="text-gray-700">{recommendation}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Raw Analysis (fallback) - render as markdown */}
              {!analysisContent.summary && analysisContent.strengths.length === 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5 text-teal-600" />
                      Complete Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none prose-headings:text-gray-800 prose-p:text-gray-600 prose-li:text-gray-600 prose-strong:text-gray-800">
                      <ReactMarkdown>
                        {getAnalysisText().replace(/\\n/g, '\n').replace(/^"|"$/g, '')}
                      </ReactMarkdown>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Assessment Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Assessment Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Assessment</p>
                    <p className="text-sm text-gray-900">{resultsData.assessment.title}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Configuration</p>
                    <p className="text-sm text-gray-900">{resultsData.config.title}</p>
                  </div>
                  <Separator />
                  {resultsData.analysis.llmModel && (
                    <div>
                      <p className="text-sm font-medium text-gray-600">AI Model</p>
                      <p className="text-sm text-gray-900">{resultsData.analysis.llmModel}</p>
                    </div>
                  )}
                  {resultsData.analysis.confidenceScore != null && (
                    <div>
                      <p className="text-sm font-medium text-gray-600">Confidence Score</p>
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-teal-600 h-2 rounded-full" 
                            style={{ width: `${(resultsData.analysis.confidenceScore ?? 0) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-900">
                          {Math.round((resultsData.analysis.confidenceScore ?? 0) * 100)}%
                        </span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    onClick={() => navigate(`/micro-assessment/take/${assessmentId}`)} 
                    variant="outline" 
                    className="w-full"
                  >
                    Retake Assessment
                  </Button>
                  <Button 
                    onClick={() => window.print()} 
                    variant="outline" 
                    className="w-full"
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Print Results
                  </Button>
                  <Button 
                    onClick={() => navigate("/assessments")} 
                    className="w-full bg-teal-600 hover:bg-teal-700"
                  >
                    View All Assessments
                  </Button>
                </CardContent>
              </Card>

              {/* Framework Info */}
              {analysisContent.frameworks.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Analysis Frameworks</CardTitle>
                    <CardDescription>
                      Psychological frameworks used in this analysis
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {analysisContent.frameworks.map((framework, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {framework}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}