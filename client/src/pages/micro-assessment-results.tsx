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
  Lightbulb,
  AlertTriangle,
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import {
  DimensionRadarChart,
  DimensionBarChart,
  ProfileArchetypeCard,
  OverallScoreCard,
  DimensionDetailsList,
  InsightsCard,
} from "@/components/micro-assessment/self-assessment-visualizations";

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
  framework?: {
    id: number;
    name: string;
    dimensions?: { id: string; name: string; description: string; weight: number }[];
    profileArchetypes?: { name: string; condition: string; description: string; icon?: string }[];
  };
  analysis: {
    id: number;
    rawResponse: string;
    structuredOutput: any;
    analysisMetadata: {
      timestamp: string;
      model: string;
      tokensUsed: number;
      isStructured?: boolean;
    };
    confidence: number;
    processingStatus: string;
    createdAt: string;
  };
  generatedAt: string;
}

interface StructuredAnalysis {
  dimensionScores: { [key: string]: { score: number; level: string; interpretation: string } };
  profileArchetype: { name: string; description: string; matchConfidence: number };
  overallScore: number;
  insights: string[];
  strengths: string[];
  growthAreas: string[];
  recommendations: string[];
}

export default function MicroAssessmentResults() {
  const { assessmentId } = useParams<{ assessmentId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: resultsResponse, isLoading, error } = useQuery<{
    success: boolean;
    data: MicroAssessmentResults;
  }>({
    queryKey: ["/api/micro-assessment/results", assessmentId],
    enabled: !!assessmentId && !!user,
  });

  const resultsData = resultsResponse?.data;

  const parseAnalysisContent = (content: string) => {
    const sections = {
      summary: "",
      strengths: [] as string[],
      growthAreas: [] as string[],
      recommendations: [] as string[],
      frameworks: [] as string[],
    };

    if (!content) return sections;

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
        if (currentSection === 'summary' && !sections.summary) {
          sections.summary = line.trim();
        } else if (currentSection === 'strengths' && (line.includes('•') || line.includes('-') || line.includes('1.'))) {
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
                <Button onClick={() => navigate("/assessments")} data-testid="button-back">
                  Back to Assessments
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => window.location.reload()}
                  data-testid="button-refresh"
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

  const isStructured = resultsData.analysis.analysisMetadata?.isStructured || 
    (resultsData.analysis.structuredOutput && 
     typeof resultsData.analysis.structuredOutput === 'object' &&
     resultsData.analysis.structuredOutput.dimensionScores);

  const structuredAnalysis: StructuredAnalysis | null = isStructured 
    ? resultsData.analysis.structuredOutput 
    : null;

  const legacyContent = !isStructured ? parseAnalysisContent(resultsData.analysis.rawResponse) : null;

  const dimensions = resultsData.framework?.dimensions || [];
  const profileArchetypes = resultsData.framework?.profileArchetypes || [];
  const matchedProfileIcon = profileArchetypes.find(
    p => p.name === structuredAnalysis?.profileArchetype?.name
  )?.icon;

  return (
    <ModernDashboardLayout>
      <div className="p-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <Button 
              variant="ghost" 
              onClick={() => navigate("/assessments")}
              className="mb-4"
              data-testid="button-back-nav"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Assessments
            </Button>
            
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2" data-testid="text-page-title">
                  <Brain className="h-8 w-8 text-primary" />
                  Self-Assessment Results
                </h1>
                <p className="text-gray-600 mt-2" data-testid="text-assessment-title">
                  {isStructured ? 'Structured AI Analysis' : 'AI Analysis'} for "{resultsData.assessment.title}"
                </p>
              </div>
              <div className="text-right">
                <Badge className="bg-green-100 text-green-800" data-testid="badge-status">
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

          {isStructured && structuredAnalysis ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <OverallScoreCard overallScore={structuredAnalysis.overallScore || 0} />
                <div className="md:col-span-2">
                  <ProfileArchetypeCard 
                    profile={structuredAnalysis.profileArchetype}
                    icon={matchedProfileIcon}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <DimensionRadarChart 
                  analysis={structuredAnalysis} 
                  dimensions={dimensions}
                />
                <DimensionBarChart 
                  analysis={structuredAnalysis} 
                  dimensions={dimensions}
                />
              </div>

              <DimensionDetailsList 
                analysis={structuredAnalysis} 
                dimensions={dimensions}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InsightsCard 
                  title="Key Insights" 
                  items={structuredAnalysis.insights || []}
                  icon={Lightbulb}
                />
                <InsightsCard 
                  title="Your Strengths" 
                  items={structuredAnalysis.strengths || []}
                  icon={TrendingUp}
                  variant="success"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InsightsCard 
                  title="Growth Areas" 
                  items={structuredAnalysis.growthAreas || []}
                  icon={AlertTriangle}
                  variant="warning"
                />
                <InsightsCard 
                  title="Recommendations" 
                  items={structuredAnalysis.recommendations || []}
                  icon={Target}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                {legacyContent?.summary && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-primary" />
                        Overall Assessment Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-700 leading-relaxed">
                        {legacyContent.summary}
                      </p>
                    </CardContent>
                  </Card>
                )}

                {legacyContent?.strengths && legacyContent.strengths.length > 0 && (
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
                        {legacyContent.strengths.map((strength, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                            <span className="text-gray-700">{strength}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {legacyContent?.growthAreas && legacyContent.growthAreas.length > 0 && (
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
                        {legacyContent.growthAreas.map((area, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                            <span className="text-gray-700">{area}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {legacyContent?.recommendations && legacyContent.recommendations.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-purple-700">
                        <Users className="h-5 w-5" />
                        Actionable Recommendations
                      </CardTitle>
                      <CardDescription>
                        Suggested next steps for development
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-3">
                        {legacyContent.recommendations.map((rec, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0" />
                            <span className="text-gray-700">{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </div>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      Analysis Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-500">Model</p>
                      <p className="font-medium">{resultsData.analysis.analysisMetadata.model}</p>
                    </div>
                    <Separator />
                    <div>
                      <p className="text-sm text-gray-500">Confidence</p>
                      <p className="font-medium">{(resultsData.analysis.confidence * 100).toFixed(0)}%</p>
                    </div>
                    <Separator />
                    <div>
                      <p className="text-sm text-gray-500">Generated At</p>
                      <p className="font-medium">
                        {new Date(resultsData.analysis.analysisMetadata.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
