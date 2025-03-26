import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { FileText, BarChart2, CheckCircle2, AlertTriangle, Brain, Sigma, ArrowUpRight, Lightbulb, Award, ChevronDown, ChevronUp } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

interface AssessmentInsight {
  summary: string;
  strengths: string[];
  developmentAreas: string[];
  blindSpots?: string[];
  hiddenStrengths?: string[];
  recommendations: string[];
}

interface AssessmentInsightsCardProps {
  userId: number;
  assignmentId?: number; // Optional, will try to find the most recent assignment if not provided
}

export function AssessmentInsightsCard({ userId, assignmentId }: AssessmentInsightsCardProps) {
  const { toast } = useToast();
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Fetch the user's assessment assignments if no assignmentId is provided
  const { data: assignmentsData, isLoading: isLoadingAssignments } = useQuery({
    queryKey: ["/api/assessments-360/user/assignments"],
    enabled: !assignmentId, // Only run this query if no assignmentId was provided
  });
  
  // Determine the assignmentId to use (either provided or most recent)
  const effectiveAssignmentId = assignmentId || (
    assignmentsData?.data && assignmentsData.data.length > 0
      ? assignmentsData.data
          .filter((a: any) => a.status === "completed")
          .sort((a: any, b: any) => {
            const dateA = a.completedAt ? new Date(a.completedAt) : new Date(0);
            const dateB = b.completedAt ? new Date(b.completedAt) : new Date(0);
            return dateB.getTime() - dateA.getTime();
          })[0]?.id
      : undefined
  );
  
  // Fetch assessment insights for the determined assignmentId
  const {
    data: insightsData,
    isLoading: isLoadingInsights,
    isError,
    error,
  } = useQuery({
    queryKey: ["/api/assessment-insights", effectiveAssignmentId],
    enabled: !!effectiveAssignmentId,
  });

  // Generate insights on demand
  const generateInsightsMutation = useMutation({
    mutationFn: async () => {
      if (!effectiveAssignmentId) {
        throw new Error("No assessment assignment selected");
      }
      const response = await fetch(`/api/assessment-insights/${effectiveAssignmentId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate insights");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Insights generated",
        description: "Your assessment insights have been updated",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/assessment-insights", effectiveAssignmentId] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to generate insights",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const insights: AssessmentInsight | undefined = insightsData?.data;

  if (isLoadingAssignments || (!assignmentId && !assignmentsData)) {
    return <AssessmentInsightsCardSkeleton />;
  }

  if ((!effectiveAssignmentId || (!assignmentId && assignmentsData?.data?.length === 0))) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Assessment Insights
          </CardTitle>
          <CardDescription>
            No completed assessments found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Brain className="h-12 w-12 mx-auto text-muted-foreground/60 mb-3" />
            <p>Complete a 360-degree assessment to see insights about your strengths and areas for growth.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoadingInsights) {
    return <AssessmentInsightsCardSkeleton />;
  }

  if (isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Error Loading Insights
          </CardTitle>
          <CardDescription>
            There was a problem loading your assessment insights
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "An unknown error occurred"}
          </p>
          <Button 
            variant="outline" 
            className="mt-4"
            onClick={() => generateInsightsMutation.mutate()}
            disabled={generateInsightsMutation.isPending}
          >
            {generateInsightsMutation.isPending ? "Generating..." : "Generate Insights"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!insights) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Assessment Insights
          </CardTitle>
          <CardDescription>
            No insights available yet
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Brain className="h-12 w-12 mx-auto text-muted-foreground/60 mb-3" />
            <p>Generate insights from your completed assessment</p>
            <Button 
              className="mt-4"
              onClick={() => generateInsightsMutation.mutate()}
              disabled={generateInsightsMutation.isPending}
            >
              {generateInsightsMutation.isPending ? "Generating..." : "Generate Insights"}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              Assessment Insights
            </CardTitle>
            <CardDescription>
              Key findings from your 360-degree assessment
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setIsExpanded(!isExpanded)}>
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Summary */}
          <div className="rounded-lg bg-primary/5 p-4">
            <p className="text-sm font-medium text-primary">{insights.summary}</p>
          </div>

          {/* Main content - conditional on expanded state */}
          {isExpanded && (
            <Tabs defaultValue="strengths" className="w-full">
              <TabsList className="grid grid-cols-3 mb-4">
                <TabsTrigger value="strengths">Strengths</TabsTrigger>
                <TabsTrigger value="development">Development Areas</TabsTrigger>
                <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
              </TabsList>
              
              <TabsContent value="strengths" className="space-y-4">
                <div className="space-y-2">
                  {insights.strengths.map((strength, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                      <p className="text-sm">{strength}</p>
                    </div>
                  ))}
                </div>
                
                {insights.hiddenStrengths && insights.hiddenStrengths.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                      <Award className="h-4 w-4 text-amber-500" />
                      Hidden Strengths
                    </h4>
                    <div className="space-y-2 pl-6">
                      {insights.hiddenStrengths.map((strength, index) => (
                        <p key={index} className="text-sm">{strength}</p>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="development" className="space-y-4">
                <div className="space-y-2">
                  {insights.developmentAreas.map((area, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <ArrowUpRight className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
                      <p className="text-sm">{area}</p>
                    </div>
                  ))}
                </div>
                
                {insights.blindSpots && insights.blindSpots.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                      Blind Spots
                    </h4>
                    <div className="space-y-2 pl-6">
                      {insights.blindSpots.map((blindSpot, index) => (
                        <p key={index} className="text-sm">{blindSpot}</p>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="recommendations" className="space-y-4">
                <div className="space-y-3">
                  {insights.recommendations.map((recommendation, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <Lightbulb className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                      <p className="text-sm">{recommendation}</p>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          )}
          
          {/* Show expand/collapse hint when collapsed */}
          {!isExpanded && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="w-full text-muted-foreground text-sm"
              onClick={() => setIsExpanded(true)}
            >
              Show details
              <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function AssessmentInsightsCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <Skeleton className="h-6 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Skeleton className="h-16 w-full mb-4" />
        <div className="space-y-3">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-5/6" />
        </div>
      </CardContent>
    </Card>
  );
}