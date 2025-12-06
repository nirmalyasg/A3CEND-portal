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
import {
  Brain,
  Target,
  TrendingUp,
  Users,
  ArrowLeft,
  FileText,
  Calendar,
  CheckCircle,
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

// Types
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
  };
  analysis: {
    id: number;
    rawResponse: string;
    structuredOutput: any;
    analysisMetadata: {
      timestamp: string;
      model: string;
      tokensUsed: number;
    };
    confidence: number;
    processingStatus: string;
    createdAt: string;
  };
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
    queryKey: ["/api/micro-assessment/results", assessmentId],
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

  const analysisContent = parseAnalysisContent(resultsData.analysis.rawResponse);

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

              {/* Raw Analysis (fallback) */}
              {!analysisContent.summary && analysisContent.strengths.length === 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5 text-teal-600" />
                      Complete Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none">
                      <pre className="whitespace-pre-wrap text-gray-700 font-sans">
                        {resultsData.analysis.rawResponse}
                      </pre>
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
                  <div>
                    <p className="text-sm font-medium text-gray-600">AI Model</p>
                    <p className="text-sm text-gray-900">{resultsData.analysis.analysisMetadata.model}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Confidence Score</p>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-teal-600 h-2 rounded-full" 
                          style={{ width: `${resultsData.analysis.confidence * 100}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-900">
                        {Math.round(resultsData.analysis.confidence * 100)}%
                      </span>
                    </div>
                  </div>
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