import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, Check, AlertTriangle, Star, TrendingUp, TrendingDown, EyeOff, Target } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { processAssessmentInsights } from "@/tools/assessment-data-processor";

interface AssessmentInsightItem {
  competency: string;
  description: string;
}

interface AssessmentRecommendation {
  text: string;
}

interface AssessmentInsights {
  summary: string;
  strengths: AssessmentInsightItem[] | string[];
  developmentAreas: AssessmentInsightItem[] | string[];
  blindSpots?: AssessmentInsightItem[] | string[];
  hiddenStrengths?: AssessmentInsightItem[] | string[];
  recommendations: AssessmentRecommendation[] | string[];
  // Processing metadata fields (added to support chunked document processing)
  processingMethod?: 'standard' | 'chunked';
  extractionMethod?: string;
  textLength?: number;
  chunkCount?: number;
}

interface AssessmentInsightsCardProps {
  assessmentId?: number;
  insights?: AssessmentInsights;
  isLoading?: boolean;
  error?: string;
  documentTitle?: string;
}

export function AssessmentInsightsCard({ 
  assessmentId, 
  insights, 
  isLoading = false,
  error,
  documentTitle
}: AssessmentInsightsCardProps) {
  const [activeTab, setActiveTab] = React.useState("summary");
  const [fetchedInsights, setFetchedInsights] = React.useState<AssessmentInsights | null>(null);
  const [isFetching, setIsFetching] = React.useState(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);

  // Track processing method for advanced UI feedback
  const [processingMethod, setProcessingMethod] = React.useState<string | null>(null);

  // Use passed insights if available, otherwise fetch them when assessmentId changes
  React.useEffect(() => {
    if (insights) {
      setFetchedInsights(insights);
      // Check if insights contain processing method info (from chunked processing)
      if (insights.processingMethod) {
        setProcessingMethod(insights.processingMethod);
      }
      return;
    }

    if (assessmentId) {
      fetchAssessmentInsights(assessmentId);
    }
  }, [assessmentId, insights]);

  async function fetchAssessmentInsights(id: number) {
    try {
      setIsFetching(true);
      setFetchError(null);
      
      const response = await fetch(`/api/assessment-insights/${id}`);
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || "Failed to fetch assessment insights");
      }
      
      if (result.success && result.data) {
        // Process the insights to ensure consistent structure
        const processedInsights = processAssessmentInsights(result.data);
        setFetchedInsights(processedInsights);
      } else {
        throw new Error("No insights data available");
      }
    } catch (err) {
      console.error("Error fetching assessment insights:", err);
      setFetchError(err instanceof Error ? err.message : "Unknown error occurred");
    } finally {
      setIsFetching(false);
    }
  }

  // Use either provided insights or fetched insights, ensuring both are properly processed
  const displayInsights = insights ? 
    processAssessmentInsights(insights) : 
    fetchedInsights;
  const showLoading = isLoading || isFetching;
  const showError = error || fetchError;

  if (showLoading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Assessment Insights</CardTitle>
          <CardDescription>Analyzing your assessment results...</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-12">
          <LoadingSpinner size="lg" />
        </CardContent>
      </Card>
    );
  }

  if (showError) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Assessment Insights</CardTitle>
          <CardDescription>Unable to load insights</CardDescription>
        </CardHeader>
        <CardContent className="text-center py-8">
          <AlertTriangle className="mx-auto h-12 w-12 text-amber-500 mb-4" />
          <p className="text-muted-foreground">{showError}</p>
        </CardContent>
      </Card>
    );
  }

  if (!displayInsights) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Assessment Insights</CardTitle>
          <CardDescription>No assessment insights available</CardDescription>
        </CardHeader>
        <CardContent className="text-center py-8">
          <p className="text-muted-foreground">Complete a 360-degree assessment to see insights here</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Assessment Insights</CardTitle>
        <CardDescription className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            AI-powered analysis of your 360-degree assessment results
            {displayInsights?.processingMethod === 'chunked' && (
              <Badge variant="outline" className="ml-2 bg-blue-50 text-blue-700 border-blue-200 text-xs">
                <TrendingUp className="h-3 w-3 mr-1" />
                Advanced Processing
              </Badge>
            )}
          </div>
          {documentTitle && (
            <div className="text-xs text-muted-foreground mt-1">
              Based on: {documentTitle}
            </div>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-5 mb-4">
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="strengths">Strengths</TabsTrigger>
            <TabsTrigger value="development">Development</TabsTrigger>
            <TabsTrigger value="blind-spots">Blind Spots</TabsTrigger>
            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
          </TabsList>

          <TabsContent value="summary" className="space-y-4">
            <div className="prose">
              <h3 className="text-xl font-medium flex items-center gap-2">
                <Star className="h-5 w-5 text-amber-500" /> 
                Overview
              </h3>
              <p>{displayInsights.summary}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className="space-y-2">
                <h4 className="text-lg font-medium flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-500" /> 
                  Key Strengths
                </h4>
                <ul className="space-y-1">
                  {displayInsights.strengths.slice(0, 3).map((strength, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-emerald-500 mt-1 flex-shrink-0" />
                      <span>
                        {typeof strength === 'string' 
                          ? strength 
                          : strength.competency}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="space-y-2">
                <h4 className="text-lg font-medium flex items-center gap-2">
                  <Target className="h-4 w-4 text-blue-500" /> 
                  Development Areas
                </h4>
                <ul className="space-y-1">
                  {displayInsights.developmentAreas.slice(0, 3).map((area, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <ChevronRight className="h-4 w-4 text-blue-500 mt-1 flex-shrink-0" />
                      <span>
                        {typeof area === 'string' 
                          ? area 
                          : area.competency}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="strengths" className="space-y-4">
            <h3 className="text-xl font-medium flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" /> 
              Your Strengths
            </h3>
            <p className="text-muted-foreground mb-4">
              Areas where both you and others rated your competencies highly
            </p>
            
            <ul className="space-y-4">
              {displayInsights.strengths.map((strength, index) => (
                <li key={index} className="flex items-start gap-3 border-b pb-3 last:border-0">
                  <div className="bg-emerald-100 dark:bg-emerald-950 rounded-full p-2 flex-shrink-0 mt-1">
                    <Check className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <p className="font-medium">
                      {typeof strength === 'string' 
                        ? strength 
                        : strength.competency}
                    </p>
                    <Progress 
                      value={90 - (index * 5)} 
                      className="h-2 mt-2 bg-muted"
                      aria-label={`Strength level: ${90 - (index * 5)}%`}
                    />
                  </div>
                </li>
              ))}
            </ul>
            
            {displayInsights.hiddenStrengths && displayInsights.hiddenStrengths.length > 0 && (
              <div className="mt-8">
                <h4 className="text-lg font-medium flex items-center gap-2 mb-3">
                  <Star className="h-4 w-4 text-amber-500" /> 
                  Hidden Strengths
                </h4>
                <p className="text-muted-foreground mb-4">
                  Areas where others rated you higher than you rated yourself
                </p>
                
                <ul className="space-y-3">
                  {displayInsights.hiddenStrengths.map((strength, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <div className="bg-amber-100 dark:bg-amber-950 rounded-full p-1.5 flex-shrink-0 mt-1">
                        <Star className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      </div>
                      <p>
                        {typeof strength === 'string' 
                          ? strength 
                          : strength.competency}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </TabsContent>

          <TabsContent value="development" className="space-y-4">
            <h3 className="text-xl font-medium flex items-center gap-2">
              <Target className="h-5 w-5 text-blue-500" /> 
              Development Areas
            </h3>
            <p className="text-muted-foreground mb-4">
              Areas where there's an opportunity for professional growth
            </p>
            
            <ul className="space-y-4">
              {displayInsights.developmentAreas.map((area, index) => (
                <li key={index} className="flex items-start gap-3 border-b pb-3 last:border-0">
                  <div className="bg-blue-100 dark:bg-blue-950 rounded-full p-2 flex-shrink-0 mt-1">
                    <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="font-medium">
                      {typeof area === 'string' 
                        ? area 
                        : area.competency}
                    </p>
                    <Progress 
                      value={40 + (index * 5)} 
                      className="h-2 mt-2 bg-muted"
                      aria-label={`Development opportunity: ${40 + (index * 5)}%`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="blind-spots" className="space-y-4">
            <h3 className="text-xl font-medium flex items-center gap-2">
              <EyeOff className="h-5 w-5 text-purple-500" /> 
              Blind Spots
            </h3>
            <p className="text-muted-foreground mb-4">
              Areas where you rated yourself higher than others did
            </p>
            
            {displayInsights.blindSpots && displayInsights.blindSpots.length > 0 ? (
              <ul className="space-y-4">
                {displayInsights.blindSpots.map((blindSpot, index) => (
                  <li key={index} className="flex items-start gap-3 border-b pb-3 last:border-0">
                    <div className="bg-purple-100 dark:bg-purple-950 rounded-full p-2 flex-shrink-0 mt-1">
                      <EyeOff className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div>
                      <p className="font-medium">
                        {typeof blindSpot === 'string' 
                          ? blindSpot 
                          : blindSpot.competency}
                      </p>
                      <div className="flex items-center gap-3 mt-2">
                        <Badge variant="outline" className="bg-purple-50 dark:bg-purple-950 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300">
                          Self: High
                        </Badge>
                        <Badge variant="outline" className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                          Others: Lower
                        </Badge>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-center py-6">
                <p className="text-muted-foreground">No significant blind spots detected in your assessment</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="recommendations" className="space-y-4">
            <h3 className="text-xl font-medium flex items-center gap-2">
              <Target className="h-5 w-5 text-rose-500" /> 
              Recommended Actions
            </h3>
            <p className="text-muted-foreground mb-4">
              Personalized suggestions for your professional development
            </p>
            
            <ul className="space-y-4">
              {displayInsights.recommendations.map((recommendation, index) => (
                <li key={index} className="flex items-start gap-3 border-b pb-3 last:border-0">
                  <div className="bg-rose-100 dark:bg-rose-950 rounded-full p-2 flex-shrink-0 mt-1">
                    <Target className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                  </div>
                  <p>
                    {typeof recommendation === 'string' 
                      ? recommendation 
                      : recommendation.text}
                  </p>
                </li>
              ))}
            </ul>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}