import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart as BarChartIcon, Download, Info } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { Tooltip as UITooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";

type ReportData = {
  summary: {
    overallScore: number;
    responseRate: number;
    completedResponses: number;
    pendingResponses: number;
    topStrengths: string[];
    topDevelopmentAreas: string[];
  };
  categoryScores: {
    category: string;
    selfScore: number;
    othersScore: number;
    gap: number;
  }[];
  questionDetails: {
    questionId: number;
    question: string;
    category: string;
    selfRating?: number;
    averageRating: number;
    responseCounts: { [rating: number]: number };
  }[];
  relationshipBreakdown?: {
    relationship: string;
    count: number;
    averageScore: number;
  }[];
  comments?: string[];
};

type AssessmentReportVisualProps = {
  report: ReportData;
  onDownload: () => void;
  isDownloading: boolean;
};

export function AssessmentReportVisual({ report, onDownload, isDownloading }: AssessmentReportVisualProps) {
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  
  // Set initial category on first render using useEffect
  React.useEffect(() => {
    if (!selectedCategory && report.categoryScores.length > 0) {
      setSelectedCategory(report.categoryScores[0].category);
    }
  }, [report.categoryScores, selectedCategory]);
  
  // Process data for comparison chart
  const getComparisonData = () => {
    // Filter questions for selected category
    let filteredQuestions = selectedCategory 
      ? report.questionDetails.filter(q => q.category === selectedCategory)
      : report.questionDetails;
      
    // If there are too many questions, limit to a reasonable number
    if (filteredQuestions.length > 8) {
      filteredQuestions = filteredQuestions.slice(0, 8);
    }
    
    // Map to chart data format
    return filteredQuestions.map(q => ({
      question: q.question.length > 40 ? q.question.substring(0, 40) + '...' : q.question,
      Self: q.selfRating || 0,
      Others: q.averageRating,
    }));
  };
  
  // Process relationship breakdown data for the chart
  const getRelationshipChartData = () => {
    if (!report.relationshipBreakdown) return [];
    
    // Add 'Self' to the relationship breakdown if it exists in questionDetails
    const selfData = report.categoryScores.length > 0 
      ? {
          relationship: 'Self',
          count: 1,
          averageScore: report.categoryScores.reduce((sum, cat) => sum + cat.selfScore, 0) / report.categoryScores.length
        }
      : null;
      
    const relationshipData = report.relationshipBreakdown.map(r => ({
      relationship: formatRelationship(r.relationship),
      averageScore: r.averageScore,
      count: r.count
    }));
    
    return selfData ? [selfData, ...relationshipData] : relationshipData;
  };
  
  // Process category scores for radar chart
  const getRadarChartData = () => {
    return report.categoryScores.map(cat => ({
      category: cat.category,
      Self: cat.selfScore,
      Others: cat.othersScore,
    }));
  };
  
  // Format relationship string for display
  const formatRelationship = (relationship: string) => {
    switch (relationship) {
      case 'direct_report':
        return 'Direct Report';
      case 'peer':
        return 'Peer';
      case 'manager':
        return 'Manager';
      case 'self':
        return 'Self';
      default:
        return relationship.charAt(0).toUpperCase() + relationship.slice(1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Assessment Report</h2>
        <Button
          variant="outline"
          onClick={onDownload}
          disabled={isDownloading}
        >
          {isDownloading ? (
            <span className="animate-spin mr-2">⟳</span>
          ) : (
            <Download className="h-4 w-4 mr-2" />
          )}
          Download Full Report
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Overall Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{report.summary.overallScore.toFixed(1)}</div>
            <p className="text-sm text-muted-foreground">out of 5.0</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Response Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{report.summary.responseRate.toFixed(0)}%</div>
            <p className="text-sm text-muted-foreground">
              {report.summary.completedResponses} of {report.summary.completedResponses + report.summary.pendingResponses} responded
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Gap Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {Math.abs(
                (report.categoryScores.reduce((sum, cat) => sum + cat.selfScore, 0) / report.categoryScores.length) -
                (report.categoryScores.reduce((sum, cat) => sum + cat.othersScore, 0) / report.categoryScores.length)
              ).toFixed(1)}
            </div>
            <p className="text-sm text-muted-foreground">average difference between self and others</p>
          </CardContent>
        </Card>
      </div>
      
      <Tabs defaultValue="competency" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="competency">Competency Breakdown</TabsTrigger>
          <TabsTrigger value="relationship">Relationship View</TabsTrigger>
          <TabsTrigger value="radar">Radar Analysis</TabsTrigger>
        </TabsList>
        
        <TabsContent value="competency" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">Competency Comparison</h3>
            <Select 
              value={selectedCategory || ''} 
              onValueChange={(value) => setSelectedCategory(value)}
            >
              <SelectTrigger className="w-[240px]">
                <SelectValue placeholder="Select a competency" />
              </SelectTrigger>
              <SelectContent>
                {Array.from(new Set(report.questionDetails.map(q => q.category)))
                  .filter(category => category && category.trim() !== '') // Filter out empty categories
                  .map(category => (
                    <SelectItem key={category} value={category || 'uncategorized'}>
                      {category || 'Uncategorized'}
                    </SelectItem>
                  ))
                }
              </SelectContent>
            </Select>
          </div>
          
          <div className="w-full h-[400px] bg-white p-4 rounded-lg">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={getComparisonData()}
                layout="vertical"
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 5]} />
                <YAxis type="category" dataKey="question" width={150} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Self" fill="#8884d8" name="Self Rating" />
                <Bar dataKey="Others" fill="#82ca9d" name="Others Rating" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </TabsContent>
        
        <TabsContent value="relationship" className="space-y-4">
          <h3 className="text-lg font-medium">Ratings by Relationship</h3>
          
          <div className="w-full h-[400px] bg-white p-4 rounded-lg">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={getRelationshipChartData()}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="relationship" />
                <YAxis domain={[0, 5]} />
                <Tooltip 
                  formatter={(value, name) => [value, name]} 
                  labelFormatter={(label) => `Relationship: ${label}`}
                />
                <Legend />
                <Bar dataKey="averageScore" fill="#4DA6FF" name="Average Score" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-6">
            {getRelationshipChartData().map((item) => (
              <Card key={item.relationship} className="bg-gray-50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">{item.relationship}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{item.averageScore.toFixed(1)}</div>
                  <p className="text-xs text-muted-foreground">{item.count} respondent{item.count !== 1 ? 's' : ''}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
        
        <TabsContent value="radar" className="space-y-4">
          <div className="flex items-center">
            <h3 className="text-lg font-medium">Competency Radar</h3>
            <TooltipProvider>
              <UITooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="ml-2">
                    <Info className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">
                    This radar chart shows the comparison between self-assessment and others' ratings across different competency categories.
                  </p>
                </TooltipContent>
              </UITooltip>
            </TooltipProvider>
          </div>
          
          <div className="w-full h-[500px] bg-white p-4 rounded-lg">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart outerRadius={190} data={getRadarChartData()}>
                <PolarGrid />
                <PolarAngleAxis dataKey="category" />
                <PolarRadiusAxis domain={[0, 5]} />
                <Radar
                  name="Self"
                  dataKey="Self"
                  stroke="#8884d8"
                  fill="#8884d8"
                  fillOpacity={0.2}
                />
                <Radar
                  name="Others"
                  dataKey="Others"
                  stroke="#82ca9d"
                  fill="#82ca9d"
                  fillOpacity={0.2}
                />
                <Legend />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </TabsContent>
      </Tabs>
      
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-medium mb-2">Top Strengths</h3>
          <div className="space-y-2">
            {report.summary.topStrengths.map((strength, idx) => (
              <div key={idx} className="p-3 bg-green-50 border border-green-100 rounded-md">
                <Badge variant="outline" className="bg-green-100 mb-1">Strength {idx + 1}</Badge>
                <p>{strength}</p>
              </div>
            ))}
          </div>
        </div>
        
        <div>
          <h3 className="text-lg font-medium mb-2">Development Areas</h3>
          <div className="space-y-2">
            {report.summary.topDevelopmentAreas.map((area, idx) => (
              <div key={idx} className="p-3 bg-blue-50 border border-blue-100 rounded-md">
                <Badge variant="outline" className="bg-blue-100 mb-1">Development Area {idx + 1}</Badge>
                <p>{area}</p>
              </div>
            ))}
          </div>
        </div>
        
        {report.comments && report.comments.length > 0 && (
          <div>
            <h3 className="text-lg font-medium mb-2">Feedback & Comments</h3>
            <div className="space-y-2">
              {report.comments.map((comment, idx) => (
                <div key={idx} className="p-3 bg-gray-50 border border-gray-100 rounded-md">
                  <p className="italic">"{comment}"</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}