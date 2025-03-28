import { useState, useEffect } from 'react';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BarChart2, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  Loader2, 
  ChevronRight, 
  LightbulbIcon, 
  ArrowRight, 
  ArrowUpRight, 
  ArrowDownRight
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

// Define TypeScript interfaces for our data structure
interface AssessmentAnalysisProps {
  userId: number;
}

interface CompetencyGap {
  category: string;
  competency: string;
  selfRating: number;
  othersRating: number;
  gap: number;
}

interface AssessmentInsights {
  strengths: string[];
  developmentAreas: string[];
  blindSpots?: string[];
  hiddenStrengths?: string[];
}

interface AIAnalysis {
  summary: string;
  strengthAnalysis: string;
  developmentAnalysis: string;
  gapAnalysis: string;
  recommendations: string[];
}

interface AssessmentData {
  topGaps: CompetencyGap[];
  insights: AssessmentInsights;
  aiAnalysis: AIAnalysis;
}

export function UserProfileAssessmentInsights({ userId }: AssessmentAnalysisProps) {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [assessmentData, setAssessmentData] = useState<AssessmentData | null>(null);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [isErrorData, setIsErrorData] = useState<boolean>(false);
  
  // Debug counter for component renders
  const [renderCount, setRenderCount] = useState(0);
  
  // Component render counter
  useEffect(() => {
    setRenderCount(prev => prev + 1);
    console.log(`UserProfileAssessmentInsights rendered ${renderCount + 1} times`);
  }, []);

  // Directly fetch from the API rather than using useQuery hook
  useEffect(() => {
    const fetchAssessmentInsights = async () => {
      if (!userId) {
        console.log("No userId provided, skipping API call");
        return;
      }
      
      console.log(`Fetching assessment insights for user ${userId}...`);
      setIsLoadingData(true);
      setIsErrorData(false);
      setAssessmentData(null); // Reset data on new fetch
      
      try {
        // Using direct fetch to bypass any potential caching issues
        console.time('assessment-api-call');
        const response = await fetch(`/api/user-assessment-insights/${userId}/assessment-insights`, {
          credentials: "include",
          headers: {
            "Cache-Control": "no-cache",
            "Pragma": "no-cache"
          }
        });
        console.timeEnd('assessment-api-call');
        
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }
        
        const jsonData = await response.json();
        console.log("🔍 Raw assessment insights API response:", jsonData);
        
        if (jsonData.success && jsonData.data) {
          // Log the data structure for debugging
          console.log("✅ Received assessment data structure from real API:");
          console.log("- Summary:", jsonData.data.summary ? "present" : "missing");
          console.log("- Strengths:", Array.isArray(jsonData.data.strengths) ? 
                     `present (${jsonData.data.strengths.length})` : "not an array");
          console.log("- Development Areas:", Array.isArray(jsonData.data.developmentAreas) ? 
                     `present (${jsonData.data.developmentAreas.length})` : "not an array");
          console.log("- Blind Spots:", Array.isArray(jsonData.data.blindSpots) ? 
                     `present (${jsonData.data.blindSpots.length})` : "not an array");
          console.log("- Hidden Strengths:", Array.isArray(jsonData.data.hiddenStrengths) ? 
                     `present (${jsonData.data.hiddenStrengths.length})` : "not an array");
          console.log("- Recommendations:", Array.isArray(jsonData.data.recommendations) ? 
                     `present (${jsonData.data.recommendations.length})` : "not an array");
          
          // New API returns a different structure - let's map it to our expected format
          console.log("Transforming new API response to match component's expected format");
          
          // Create normalized data structure from the new API format
          const normalizedData: AssessmentData = {
            // Use the topGaps array if available, otherwise provide an empty array
            topGaps: Array.isArray(jsonData.data.topGaps) ? jsonData.data.topGaps : [],
            insights: {
              strengths: Array.isArray(jsonData.data.strengths) ? jsonData.data.strengths : [],
              developmentAreas: Array.isArray(jsonData.data.developmentAreas) ? jsonData.data.developmentAreas : [],
              blindSpots: Array.isArray(jsonData.data.blindSpots) ? jsonData.data.blindSpots : [],
              hiddenStrengths: Array.isArray(jsonData.data.hiddenStrengths) ? jsonData.data.hiddenStrengths : []
            },
            aiAnalysis: {
              summary: jsonData.data.summary || "Analysis not available",
              strengthAnalysis: "", // These fields aren't provided in the new API
              developmentAnalysis: "",
              gapAnalysis: "",
              recommendations: Array.isArray(jsonData.data.recommendations) ? jsonData.data.recommendations : []
            }
          };
          
          console.log("📊 Setting assessment data in state with transformed data");
          setAssessmentData(normalizedData);
        } else {
          console.error("❌ API returned success=false:", jsonData);
          setIsErrorData(true);
        }
      } catch (error) {
        console.error("❌ Error fetching assessment insights:", error);
        setIsErrorData(true);
      } finally {
        setIsLoadingData(false);
      }
    };
    
    fetchAssessmentInsights();
  }, [userId]);

  if (isLoadingData) {
    return (
      <Card className="mt-6">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary/70" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isErrorData || !assessmentData) {
    return (
      <Card className="mt-6">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-amber-600 py-4">
            <AlertTriangle className="h-5 w-5" />
            <span>Unable to load assessment insights at this time.</span>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  // Check if we have any real assessment data to display
  const hasNoData = !assessmentData.topGaps?.length && 
                    !assessmentData.insights?.strengths?.length && 
                    !assessmentData.insights?.developmentAreas?.length && 
                    !assessmentData.insights?.blindSpots?.length && 
                    !assessmentData.insights?.hiddenStrengths?.length;
                    
  // Ready for production - data is now working correctly

  const { topGaps, insights, aiAnalysis } = assessmentData;

  // Display a message if no assessment data is available
  if (hasNoData) {
    return (
      <Card className="mt-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-medium flex items-center">
            <BarChart2 className="h-5 w-5 mr-2 text-primary" />
            Assessment Analysis
          </CardTitle>
          <CardDescription>
            Comparing self-assessment with feedback from others
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-4">
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <AlertTriangle className="h-8 w-8 text-amber-500 mb-3" />
            <h3 className="text-lg font-medium mb-2">No Assessment Data Available</h3>
            <p className="text-sm text-muted-foreground max-w-md mb-4">
              Complete a 360° assessment or have others provide feedback to see your strengths, development areas, and personalized insights.
            </p>
            <p className="text-xs text-muted-foreground">
              Assessment data helps you understand how others perceive your skills and competencies compared to your self-evaluation.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-4">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-medium flex items-center">
          <BarChart2 className="h-5 w-5 mr-2 text-primary" />
          Assessment Analysis
        </CardTitle>
        <CardDescription>
          Comparing self-assessment with feedback from others
        </CardDescription>
      </CardHeader>
      <CardContent className="pb-4">
        <Tabs defaultValue="overview" className="w-full" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="gaps">Top Gaps</TabsTrigger>
            <TabsTrigger value="analysis">AI Analysis</TabsTrigger>
          </TabsList>
          
          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="space-y-4">
              {/* Strengths Section */}
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center">
                  <TrendingUp className="h-4 w-4 mr-2 text-green-500" />
                  Top Strengths
                </h4>
                <div className="space-y-2">
                  {insights?.strengths?.length > 0 ? (
                    insights.strengths.map((strength, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <ChevronRight className="h-4 w-4 mt-0.5 text-green-500 flex-shrink-0" />
                        <p className="text-sm">{strength}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No strength data available</p>
                  )}
                </div>
              </div>
              
              {/* Development Areas Section */}
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center">
                  <TrendingDown className="h-4 w-4 mr-2 text-amber-500" />
                  Development Areas
                </h4>
                <div className="space-y-2">
                  {insights?.developmentAreas?.length > 0 ? (
                    insights.developmentAreas.map((area, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <ChevronRight className="h-4 w-4 mt-0.5 text-amber-500 flex-shrink-0" />
                        <p className="text-sm">{area}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No development areas identified</p>
                  )}
                </div>
              </div>
              
              {/* Hidden Strengths Section (if available) */}
              {insights.hiddenStrengths && insights.hiddenStrengths.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center">
                    <ArrowUpRight className="h-4 w-4 mr-2 text-blue-500" />
                    Hidden Strengths
                  </h4>
                  <p className="text-xs text-gray-500 mb-2">Areas where others rate you higher than you rate yourself</p>
                  <div className="space-y-2">
                    {insights.hiddenStrengths.map((strength, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <ChevronRight className="h-4 w-4 mt-0.5 text-blue-500 flex-shrink-0" />
                        <p className="text-sm">{strength}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Blind Spots Section (if available) */}
              {insights.blindSpots && insights.blindSpots.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center">
                    <ArrowDownRight className="h-4 w-4 mr-2 text-purple-500" />
                    Blind Spots
                  </h4>
                  <p className="text-xs text-gray-500 mb-2">Areas where you rate yourself higher than others rate you</p>
                  <div className="space-y-2">
                    {insights.blindSpots.map((blindSpot, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <ChevronRight className="h-4 w-4 mt-0.5 text-purple-500 flex-shrink-0" />
                        <p className="text-sm">{blindSpot}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
          
          {/* Gaps Tab */}
          <TabsContent value="gaps" className="space-y-4">
            <div>
              <p className="text-sm text-gray-600 mb-4">
                These are the areas with the biggest differences between how you see yourself and how others see you.
              </p>
              
              {topGaps?.length > 0 ? (
                topGaps.map((gap: CompetencyGap, index: number) => (
                  <div key={index} className="mb-6">
                    <div className="flex justify-between mb-1">
                      <div>
                        <h4 className="text-sm font-medium">{gap.competency}</h4>
                        <p className="text-xs text-gray-500">{gap.category}</p>
                      </div>
                      <Badge 
                        variant={gap.gap > 0 ? "destructive" : "default"}
                        className="ml-2"
                      >
                        {gap.gap > 0 ? '+' : ''}{gap.gap.toFixed(1)}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mt-2">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Self Rating: {gap.selfRating.toFixed(1)}</p>
                        <Progress value={(gap.selfRating / 5) * 100} className="h-2" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Others Rating: {gap.othersRating.toFixed(1)}</p>
                        <Progress value={(gap.othersRating / 5) * 100} className="h-2" />
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground p-4 text-center bg-gray-50 rounded-md">
                  No significant gaps detected between your self-assessment and others' ratings
                </p>
              )}
            </div>
          </TabsContent>
          
          {/* AI Analysis Tab */}
          <TabsContent value="analysis" className="space-y-4">
            <div className="space-y-6">
              {/* Summary Section */}
              <div>
                <h4 className="text-sm font-semibold mb-2">Summary</h4>
                <p className="text-sm text-gray-700">{aiAnalysis.summary}</p>
              </div>
              
              {/* Strengths Section */}
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center">
                  <TrendingUp className="h-4 w-4 mr-2 text-green-500" />
                  Strengths
                </h4>
                {insights?.strengths?.length > 0 ? (
                  <div className="space-y-2">
                    {insights.strengths.map((strength, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <ChevronRight className="h-4 w-4 mt-0.5 text-green-500 flex-shrink-0" />
                        <p className="text-sm">{strength}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No strength data available</p>
                )}
              </div>
              
              {/* Development Areas Section */}
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center">
                  <TrendingDown className="h-4 w-4 mr-2 text-amber-500" />
                  Development Areas
                </h4>
                {insights?.developmentAreas?.length > 0 ? (
                  <div className="space-y-2">
                    {insights.developmentAreas.map((area, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <ChevronRight className="h-4 w-4 mt-0.5 text-amber-500 flex-shrink-0" />
                        <p className="text-sm">{area}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No development areas identified</p>
                )}
              </div>
              
              {/* Competency Gaps Section */}
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center">
                  <BarChart2 className="h-4 w-4 mr-2 text-blue-500" />
                  Competency Gaps
                </h4>
                {topGaps?.length > 0 ? (
                  <div className="space-y-3">
                    {topGaps.map((gap, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <Badge 
                          variant={gap.gap > 0 ? "destructive" : "default"}
                          className="mt-0.5 flex-shrink-0"
                        >
                          {gap.gap > 0 ? '+' : ''}{gap.gap.toFixed(1)}
                        </Badge>
                        <div>
                          <p className="text-sm font-medium">{gap.competency}</p>
                          <p className="text-xs text-muted-foreground">
                            Self: {gap.selfRating.toFixed(1)} | Others: {gap.othersRating.toFixed(1)} 
                            {gap.gap > 0 ? " (Potential blind spot)" : " (Hidden strength)"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No significant competency gaps identified</p>
                )}
              </div>
              
              {/* Recommendations */}
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center">
                  <LightbulbIcon className="h-4 w-4 mr-2 text-yellow-500" />
                  Recommendations
                </h4>
                <div className="space-y-2">
                  {aiAnalysis?.recommendations?.length > 0 ? (
                    aiAnalysis.recommendations.map((recommendation, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <ArrowRight className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />
                        <p className="text-sm">{recommendation}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No specific recommendations available</p>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}