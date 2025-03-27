import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Check, 
  Target, 
  EyeOff, 
  Gem, 
  Lightbulb, 
  BarChart3, 
  ArrowUpRight 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

interface AssessmentData {
  hasAssessmentReports: boolean;
  topStrengths: string[];
  topDevelopmentAreas: string[];
  blindSpots?: string[];
  hiddenStrengths?: string[];
  recommendations?: string[];
  reportsCount: number;
  reportId?: number;
}

interface AssessmentInsightsDashboardProps {
  assessmentData: AssessmentData | undefined;
  isLoading?: boolean;
}

export function AssessmentInsightsDashboard({ 
  assessmentData,
  isLoading = false 
}: AssessmentInsightsDashboardProps) {
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!assessmentData || !assessmentData.hasAssessmentReports) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center">
            <BarChart3 className="h-5 w-5 mr-2 text-emerald-500" />
            360° Assessment Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-muted-foreground text-center py-4">
            <p>Complete a 360° assessment to see insights here.</p>
            <Button variant="outline" className="mt-4" asChild>
              <Link to="/assessments">Go to Assessments</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center">
          <BarChart3 className="h-5 w-5 mr-2 text-emerald-500" />
          360° Assessment Insights
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Strengths Section */}
        <div>
          <h3 className="text-sm font-medium mb-2 text-muted-foreground">Top Strengths</h3>
          <div className="space-y-1">
            {assessmentData.topStrengths.map((strength, index) => (
              <div key={index} className="flex items-start gap-2">
                <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-200">
                  <Check className="h-3 w-3 mr-1" /> {strength}
                </Badge>
              </div>
            ))}
          </div>
        </div>
        
        {/* Development Areas Section */}
        <div>
          <h3 className="text-sm font-medium mb-2 text-muted-foreground">Development Areas</h3>
          <div className="space-y-1">
            {assessmentData.topDevelopmentAreas.map((area, index) => (
              <div key={index} className="flex items-start gap-2">
                <Badge variant="outline" className="border-amber-300 text-amber-800 hover:bg-amber-50">
                  <ArrowUpRight className="h-3 w-3 mr-1" /> {area}
                </Badge>
              </div>
            ))}
          </div>
        </div>
        
        {/* Blind Spots Section - Conditionally Rendered */}
        {assessmentData.blindSpots && assessmentData.blindSpots.length > 0 && (
          <div>
            <h3 className="text-sm font-medium mb-2 text-muted-foreground">Blind Spots</h3>
            <div className="space-y-1">
              {assessmentData.blindSpots.map((spot, index) => (
                <div key={index} className="flex items-start gap-2">
                  <Badge variant="outline" className="border-blue-300 text-blue-800 hover:bg-blue-50">
                    <EyeOff className="h-3 w-3 mr-1" /> {spot}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Hidden Strengths Section - Conditionally Rendered */}
        {assessmentData.hiddenStrengths && assessmentData.hiddenStrengths.length > 0 && (
          <div>
            <h3 className="text-sm font-medium mb-2 text-muted-foreground">Hidden Strengths</h3>
            <div className="space-y-1">
              {assessmentData.hiddenStrengths.map((strength, index) => (
                <div key={index} className="flex items-start gap-2">
                  <Badge variant="outline" className="border-purple-300 text-purple-800 hover:bg-purple-50">
                    <Gem className="h-3 w-3 mr-1" /> {strength}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Recommendations Section - Conditionally Rendered */}
        {assessmentData.recommendations && assessmentData.recommendations.length > 0 && (
          <div>
            <h3 className="text-sm font-medium mb-2 text-muted-foreground">Recommendations</h3>
            <div className="space-y-1">
              {assessmentData.recommendations.map((rec, index) => (
                <div key={index} className="flex items-start gap-2">
                  <Badge variant="outline" className="border-green-300 text-green-800 hover:bg-green-50">
                    <Lightbulb className="h-3 w-3 mr-1" /> {rec}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* View Full Report Button */}
        <Button variant="link" className="p-0 h-auto text-primary text-sm mt-2" asChild>
          <Link to={assessmentData.reportId ? `/assessments/report/${assessmentData.reportId}` : "/assessments?tab=assigned"}>
            View Full Assessment Report
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}