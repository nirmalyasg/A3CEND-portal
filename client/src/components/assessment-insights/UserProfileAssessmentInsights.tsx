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
  absoluteGap?: number;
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

  // Fetch the detailed assessment responses rather than simple insights
  useEffect(() => {
    const fetchAssessmentData = async () => {
      if (!userId) {
        console.log("No userId provided, skipping API call");
        return;
      }
      
      console.log(`Fetching detailed assessment data for user ${userId}...`);
      setIsLoadingData(true);
      setIsErrorData(false);
      setAssessmentData(null); // Reset data on new fetch
      
      try {
        // First try to get detailed response data with gap analysis
        console.time('assessment-responses-api-call');
        const responseDataResponse = await fetch(`/api/user-assessment-insights/${userId}/assessment-responses`, {
          credentials: "include",
          headers: {
            "Cache-Control": "no-cache",
            "Pragma": "no-cache"
          }
        });
        console.timeEnd('assessment-responses-api-call');
        
        // If detailed responses not available, fall back to existing insights API
        if (!responseDataResponse.ok) {
          console.log("📝 Detailed assessment responses not available, falling back to insights API");
          
          const insightsResponse = await fetch(`/api/user-assessment-insights/${userId}/assessment-insights`, {
            credentials: "include",
            headers: {
              "Cache-Control": "no-cache",
              "Pragma": "no-cache"
            }
          });
          
          if (!insightsResponse.ok) {
            throw new Error(`API error: ${insightsResponse.status}`);
          }
          
          const insightsData = await insightsResponse.json();
          console.log("🔍 Fallback assessment insights API response:", insightsData);
          
          if (insightsData.success && insightsData.data) {
            // Log the data structure for debugging
            console.log("✅ Received assessment data structure from fallback API");
            
            // Create normalized data structure from the fallback API format
            const normalizedData: AssessmentData = {
              // Use the topGaps array if available, otherwise provide an empty array
              topGaps: Array.isArray(insightsData.data.topGaps) ? insightsData.data.topGaps : [],
              insights: {
                strengths: Array.isArray(insightsData.data.strengths) ? insightsData.data.strengths : [],
                developmentAreas: Array.isArray(insightsData.data.developmentAreas) ? insightsData.data.developmentAreas : [],
                blindSpots: Array.isArray(insightsData.data.blindSpots) ? insightsData.data.blindSpots : [],
                hiddenStrengths: Array.isArray(insightsData.data.hiddenStrengths) ? insightsData.data.hiddenStrengths : []
              },
              aiAnalysis: {
                summary: insightsData.data.summary || "Analysis not available",
                strengthAnalysis: "", // These fields aren't provided in the fallback API
                developmentAnalysis: "",
                gapAnalysis: "",
                recommendations: Array.isArray(insightsData.data.recommendations) ? insightsData.data.recommendations : []
              }
            };
            
            console.log("📊 Setting assessment data in state with fallback data");
            setAssessmentData(normalizedData);
            return;
          } else {
            console.error("❌ Fallback API returned success=false:", insightsData);
            setIsErrorData(true);
            return;
          }
        }
        
        // Process the detailed response data if successful
        const detailedData = await responseDataResponse.json();
        console.log("🔍 Raw assessment responses API response:", detailedData);
        
        if (detailedData.success && detailedData.data) {
          console.log("✅ Received detailed assessment data structure");
          
          // Use the response data to analyze with OpenAI
          console.log("🤖 Sending assessment data to OpenAI for analysis");
          
          // Prepare data for analysis endpoint
          const analysisResponse = await fetch(`/api/user-assessment-insights/${userId}/analyze-responses`, {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-cache'
            },
            body: JSON.stringify({
              assessmentData: detailedData.data
            })
          });
          
          if (!analysisResponse.ok) {
            console.error(`❌ Analysis API error: ${analysisResponse.status}`);
            
            // Even if analysis fails, we can still display the raw data
            const normalizedData: AssessmentData = {
              topGaps: (detailedData.data.competencyGaps || []) as CompetencyGap[],
              insights: {
                strengths: [],
                developmentAreas: [],
                blindSpots: [],
                hiddenStrengths: []
              },
              aiAnalysis: {
                summary: "Unable to generate an analysis at this time.",
                strengthAnalysis: "",
                developmentAnalysis: "",
                gapAnalysis: "",
                recommendations: []
              }
            };
            
            setAssessmentData(normalizedData);
            return;
          }
          
          // Get the analysis results
          const analysisData = await analysisResponse.json();
          console.log("🔍 Analysis API response:", analysisData);
          
          if (analysisData.success && analysisData.data) {
            // Format development areas with advice
            const formattedDevelopmentAreas = Array.isArray(analysisData.data.developmentAreas) ? 
              analysisData.data.developmentAreas.map((area: any) => {
                // Handle both string format and object format
                if (typeof area === 'string') {
                  return area;
                } else if (area.competency) {
                  return `${area.competency}${area.advice ? ` - ${area.advice}` : ''}`;
                }
                return area;
              }) : 
              [];
            
            // Create normalized data structure
            const normalizedData: AssessmentData = {
              topGaps: (detailedData.data.competencyGaps || []) as CompetencyGap[],
              insights: {
                strengths: Array.isArray(analysisData.data.strengths) ? analysisData.data.strengths : [],
                developmentAreas: formattedDevelopmentAreas,
                blindSpots: [], // Will be calculated from the gap data
                hiddenStrengths: [] // Will be calculated from the gap data
              },
              aiAnalysis: {
                summary: analysisData.data.summary || "Analysis completed. Review the insights below.",
                strengthAnalysis: "",
                developmentAnalysis: "",
                gapAnalysis: "",
                recommendations: Array.isArray(analysisData.data.recommendations) ? 
                  analysisData.data.recommendations : []
              }
            };
            
            // Calculate blind spots and hidden strengths from the gap data
            if (Array.isArray(detailedData.data.competencyGaps)) {
              // Cast the data to our CompetencyGap type to ensure TypeScript knows the structure
              const competencyGaps = detailedData.data.competencyGaps as CompetencyGap[];
              
              // Extract the competency name instead of using question numbers
              const blindSpots = competencyGaps
                .filter(gap => gap.gap > 0.5) // Where self rates higher by at least 0.5
                .map(gap => {
                  // Extract the competency name, removing any "Question X" prefix if present
                  const competencyName = gap.competency.replace(/^Question \d+\s*[-:]\s*/, '').trim();
                  return `${competencyName} - You rated yourself ${gap.selfRating} but others rated you ${gap.othersRating}`;
                });
              
              const hiddenStrengths = competencyGaps
                .filter(gap => gap.gap < -0.5) // Where others rate higher by at least 0.5
                .map(gap => {
                  // Extract the competency name, removing any "Question X" prefix if present
                  const competencyName = gap.competency.replace(/^Question \d+\s*[-:]\s*/, '').trim();
                  return `${competencyName} - Others rated you ${gap.othersRating} but you rated yourself ${gap.selfRating}`;
                });
              
              normalizedData.insights.blindSpots = blindSpots;
              normalizedData.insights.hiddenStrengths = hiddenStrengths;
            }
            
            console.log("📊 Setting assessment data in state with analyzed data");
            setAssessmentData(normalizedData);
          } else {
            console.error("❌ Analysis API returned success=false:", analysisData);
            
            // Fallback to just displaying the gap data
            const normalizedData: AssessmentData = {
              topGaps: (detailedData.data.competencyGaps || []) as CompetencyGap[],
              insights: {
                strengths: [],
                developmentAreas: [],
                blindSpots: [],
                hiddenStrengths: []
              },
              aiAnalysis: {
                summary: "Analysis is not available at this time. Review the competency gaps below.",
                strengthAnalysis: "",
                developmentAnalysis: "",
                gapAnalysis: "",
                recommendations: []
              }
            };
            
            setAssessmentData(normalizedData);
          }
        } else {
          console.error("❌ API returned success=false:", detailedData);
          setIsErrorData(true);
        }
      } catch (error) {
        console.error("❌ Error fetching assessment data:", error);
        setIsErrorData(true);
      } finally {
        setIsLoadingData(false);
      }
    };
    
    fetchAssessmentData();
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
                        <h4 className="text-sm font-medium">
                          {gap.competency.replace(/^Question \d+\s*[-:]\s*/, '').trim()}
                        </h4>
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
                          <p className="text-sm font-medium">
                            {gap.competency.replace(/^Question \d+\s*[-:]\s*/, '').trim()}
                          </p>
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