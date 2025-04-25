import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
    relationshipRatings?: {
      respondentId: number;
      relationship: string;
      rating: number;
    }[];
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
  
  // Helper functions for relationship-based table view
  const calculateRelationshipAverage = (questions: typeof report.questionDetails, relationshipType: string): number => {
    let sum = 0;
    let count = 0;
    
    questions.forEach(question => {
      if (question.relationshipRatings) {
        const ratingsForRelationship = question.relationshipRatings.filter(r => r.relationship === relationshipType);
        if (ratingsForRelationship.length > 0) {
          const relationshipSum = ratingsForRelationship.reduce((total, r) => total + r.rating, 0);
          sum += relationshipSum;
          count += ratingsForRelationship.length;
        }
      }
    });
    
    return count > 0 ? sum / count : 0;
  };
  
  const calculateRelationshipRating = (question: typeof report.questionDetails[0], relationshipType: string): number => {
    if (!question.relationshipRatings) return 0;
    
    const ratingsForRelationship = question.relationshipRatings.filter(r => r.relationship === relationshipType);
    if (ratingsForRelationship.length === 0) return 0;
    
    return ratingsForRelationship.reduce((sum, r) => sum + r.rating, 0) / ratingsForRelationship.length;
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
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Preparing PDF...
            </>
          ) : (
            <>
              <Download className="h-4 w-4 mr-2" />
              Download Full Report
            </>
          )}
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
      
      <Tabs defaultValue="questions" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="questions">Question Breakdown</TabsTrigger>
          <TabsTrigger value="radar">Radar Analysis</TabsTrigger>
          <TabsTrigger value="table">Rating Details</TabsTrigger>
        </TabsList>
        
        <TabsContent value="questions" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">Question-by-Question Comparison</h3>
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
          
          <div className="space-y-8">
            {selectedCategory ? (
              report.questionDetails
                .filter(q => q.category === selectedCategory)
                .map((question) => (
                  <Card key={question.questionId} className="overflow-hidden">
                    <CardHeader className="bg-gray-50 pb-3">
                      <CardTitle className="text-base font-medium">
                        {question.question}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Competency: {question.category}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4">
                      {/* Bar chart comparing all respondent types side by side */}
                      <div className="w-full h-[220px] bg-white rounded-lg mb-4">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={[{
                              name: question.question,
                              Self: question.selfRating || 0,
                              Peer: question.relationshipRatings?.filter(r => r.relationship === 'peer')
                                .reduce((sum, r) => sum + r.rating, 0) / 
                                (question.relationshipRatings?.filter(r => r.relationship === 'peer').length || 1) || 0,
                              Manager: question.relationshipRatings?.filter(r => r.relationship === 'manager')
                                .reduce((sum, r) => sum + r.rating, 0) / 
                                (question.relationshipRatings?.filter(r => r.relationship === 'manager').length || 1) || 0,
                              DirectReport: question.relationshipRatings?.filter(r => r.relationship === 'direct_report')
                                .reduce((sum, r) => sum + r.rating, 0) / 
                                (question.relationshipRatings?.filter(r => r.relationship === 'direct_report').length || 1) || 0,
                              Other: question.relationshipRatings?.filter(r => 
                                r.relationship !== 'peer' && 
                                r.relationship !== 'manager' && 
                                r.relationship !== 'direct_report' && 
                                r.relationship !== 'self')
                                .reduce((sum, r) => sum + r.rating, 0) / 
                                (question.relationshipRatings?.filter(r => 
                                  r.relationship !== 'peer' && 
                                  r.relationship !== 'manager' && 
                                  r.relationship !== 'direct_report' && 
                                  r.relationship !== 'self').length || 1) || 0
                            }]}
                            margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" tick={false} />
                            <YAxis domain={[0, 5]} />
                            <Tooltip formatter={(value) => value.toFixed(1)} />
                            <Legend />
                            <Bar dataKey="Self" fill="#8884d8" name="Self Rating" />
                            <Bar dataKey="Peer" fill="#82ca9d" name="Peer Rating" />
                            <Bar dataKey="Manager" fill="#ffc658" name="Manager Rating" />
                            <Bar dataKey="DirectReport" fill="#ff8042" name="Direct Report" />
                            <Bar dataKey="Other" fill="#d884d8" name="Other" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                        <div>
                          <h4 className="text-sm font-semibold mb-2">Rating Comparison</h4>
                          <div className="space-y-2">
                            <div className="flex items-center">
                              <div className="w-28 text-sm">Self Rating:</div>
                              <div className="flex items-center">
                                <div className="bg-purple-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                                  {question.selfRating?.toFixed(1) || 'N/A'}
                                </div>
                                <div className="w-full max-w-[200px] bg-gray-200 h-4 rounded">
                                  <div 
                                    className="bg-purple-500 h-4 rounded" 
                                    style={{ width: `${((question.selfRating || 0) / 5) * 100}%` }} 
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center">
                              <div className="w-28 text-sm">Peer Rating:</div>
                              <div className="flex items-center">
                                <div className="bg-green-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                                  {question.relationshipRatings?.filter(r => r.relationship === 'peer').length
                                    ? (question.relationshipRatings?.filter(r => r.relationship === 'peer')
                                        .reduce((sum, r) => sum + r.rating, 0) / 
                                        question.relationshipRatings?.filter(r => r.relationship === 'peer').length)
                                        .toFixed(1)
                                    : 'N/A'}
                                </div>
                                <div className="w-full max-w-[200px] bg-gray-200 h-4 rounded">
                                  <div 
                                    className="bg-green-500 h-4 rounded" 
                                    style={{ width: `${(question.relationshipRatings?.filter(r => r.relationship === 'peer').length
                                      ? (question.relationshipRatings?.filter(r => r.relationship === 'peer')
                                          .reduce((sum, r) => sum + r.rating, 0) / 
                                          question.relationshipRatings?.filter(r => r.relationship === 'peer').length) / 5 * 100
                                      : 0)}%` }} 
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center">
                              <div className="w-28 text-sm">Manager Rating:</div>
                              <div className="flex items-center">
                                <div className="bg-yellow-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                                  {question.relationshipRatings?.filter(r => r.relationship === 'manager').length
                                    ? (question.relationshipRatings?.filter(r => r.relationship === 'manager')
                                        .reduce((sum, r) => sum + r.rating, 0) / 
                                        question.relationshipRatings?.filter(r => r.relationship === 'manager').length)
                                        .toFixed(1)
                                    : 'N/A'}
                                </div>
                                <div className="w-full max-w-[200px] bg-gray-200 h-4 rounded">
                                  <div 
                                    className="bg-yellow-500 h-4 rounded" 
                                    style={{ width: `${(question.relationshipRatings?.filter(r => r.relationship === 'manager').length
                                      ? (question.relationshipRatings?.filter(r => r.relationship === 'manager')
                                          .reduce((sum, r) => sum + r.rating, 0) / 
                                          question.relationshipRatings?.filter(r => r.relationship === 'manager').length) / 5 * 100
                                      : 0)}%` }} 
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center">
                              <div className="w-28 text-sm">Direct Report:</div>
                              <div className="flex items-center">
                                <div className="bg-orange-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                                  {question.relationshipRatings?.filter(r => r.relationship === 'direct_report').length
                                    ? (question.relationshipRatings?.filter(r => r.relationship === 'direct_report')
                                        .reduce((sum, r) => sum + r.rating, 0) / 
                                        question.relationshipRatings?.filter(r => r.relationship === 'direct_report').length)
                                        .toFixed(1)
                                    : 'N/A'}
                                </div>
                                <div className="w-full max-w-[200px] bg-gray-200 h-4 rounded">
                                  <div 
                                    className="bg-orange-500 h-4 rounded" 
                                    style={{ width: `${(question.relationshipRatings?.filter(r => r.relationship === 'direct_report').length
                                      ? (question.relationshipRatings?.filter(r => r.relationship === 'direct_report')
                                          .reduce((sum, r) => sum + r.rating, 0) / 
                                          question.relationshipRatings?.filter(r => r.relationship === 'direct_report').length) / 5 * 100
                                      : 0)}%` }} 
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center">
                              <div className="w-28 text-sm">Other Rating:</div>
                              <div className="flex items-center">
                                <div className="bg-pink-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                                  {question.relationshipRatings?.filter(r => 
                                    r.relationship !== 'peer' && 
                                    r.relationship !== 'manager' && 
                                    r.relationship !== 'direct_report' && 
                                    r.relationship !== 'self').length
                                    ? (question.relationshipRatings?.filter(r => 
                                        r.relationship !== 'peer' && 
                                        r.relationship !== 'manager' && 
                                        r.relationship !== 'direct_report' && 
                                        r.relationship !== 'self')
                                        .reduce((sum, r) => sum + r.rating, 0) / 
                                        question.relationshipRatings?.filter(r => 
                                          r.relationship !== 'peer' && 
                                          r.relationship !== 'manager' && 
                                          r.relationship !== 'direct_report' && 
                                          r.relationship !== 'self').length)
                                        .toFixed(1)
                                    : 'N/A'}
                                </div>
                                <div className="w-full max-w-[200px] bg-gray-200 h-4 rounded">
                                  <div 
                                    className="bg-pink-500 h-4 rounded" 
                                    style={{ width: `${(question.relationshipRatings?.filter(r => 
                                      r.relationship !== 'peer' && 
                                      r.relationship !== 'manager' && 
                                      r.relationship !== 'direct_report' && 
                                      r.relationship !== 'self').length
                                      ? (question.relationshipRatings?.filter(r => 
                                          r.relationship !== 'peer' && 
                                          r.relationship !== 'manager' && 
                                          r.relationship !== 'direct_report' && 
                                          r.relationship !== 'self')
                                          .reduce((sum, r) => sum + r.rating, 0) / 
                                          question.relationshipRatings?.filter(r => 
                                            r.relationship !== 'peer' && 
                                            r.relationship !== 'manager' && 
                                            r.relationship !== 'direct_report' && 
                                            r.relationship !== 'self').length) / 5 * 100
                                      : 0)}%` }} 
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        <div>
                          <h4 className="text-sm font-semibold mb-2">Rating Distribution</h4>
                          <div className="flex justify-between space-x-1">
                            {[1, 2, 3, 4, 5].map(rating => {
                              const count = question.responseCounts[rating] || 0;
                              const total = Object.values(question.responseCounts).reduce((sum, c) => sum + c, 0);
                              const percentage = total > 0 ? (count / total) * 100 : 0;
                              
                              return (
                                <div key={rating} className="flex flex-col items-center">
                                  <div className="w-8 h-16 bg-gray-100 relative rounded mb-1">
                                    <div 
                                      className="absolute bottom-0 w-full bg-blue-400 rounded-b"
                                      style={{ height: `${percentage}%` }}
                                    />
                                    <div className="absolute inset-0 flex items-center justify-center text-xs font-medium">
                                      {count}
                                    </div>
                                  </div>
                                  <div className="text-xs">{rating}</div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Select a competency to view question details</p>
              </div>
            )}
          </div>
        </TabsContent>
        
        <TabsContent value="radar" className="space-y-4">
          <div className="flex items-center">
            <h3 className="text-lg font-medium">Competency Radar Analysis</h3>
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
          
          <div className="w-full h-[500px] bg-white p-4 rounded-lg shadow-sm">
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
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Self-Others Gap Analysis</CardTitle>
                <CardDescription>
                  Difference between self-perception and others' perception
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {getRadarChartData().map((item, index) => {
                    const gap = (item.Self || 0) - item.Others;
                    const isPositiveGap = gap > 0;
                    
                    return (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex-1 max-w-[180px] truncate font-medium text-sm">
                          {item.category}
                        </div>
                        <div className="flex-1 px-2">
                          <div className="relative h-2 bg-gray-100 rounded-full">
                            <div 
                              className={`absolute h-2 rounded-full ${isPositiveGap ? 'bg-yellow-400' : 'bg-blue-400'}`}
                              style={{ 
                                width: `${Math.abs(gap) * 20}%`, 
                                left: isPositiveGap ? '50%' : `${50 - Math.abs(gap) * 20}%`
                              }}
                            />
                            <div className="absolute h-4 w-[2px] bg-gray-400 top-[-1px] left-[50%]" />
                          </div>
                        </div>
                        <div className="text-right text-sm font-medium w-16">
                          {gap > 0 ? `+${gap.toFixed(1)}` : gap.toFixed(1)}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-center items-center mt-4 text-xs text-gray-500">
                  <div className="flex items-center mr-4">
                    <div className="w-3 h-3 bg-yellow-400 rounded-full mr-1"></div>
                    <span>Self rated higher</span>
                  </div>
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-blue-400 rounded-full mr-1"></div>
                    <span>Others rated higher</span>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Key Insights</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="p-3 border border-gray-100 rounded-md bg-gray-50">
                    <h4 className="text-sm font-semibold mb-1">Strongest Competencies</h4>
                    <ul className="text-sm list-disc pl-5 space-y-1">
                      {getRadarChartData()
                        .sort((a, b) => b.Others - a.Others)
                        .slice(0, 3)
                        .map((item, i) => (
                          <li key={i}>{item.category} ({item.Others.toFixed(1)})</li>
                        ))
                      }
                    </ul>
                  </div>
                  
                  <div className="p-3 border border-gray-100 rounded-md bg-gray-50">
                    <h4 className="text-sm font-semibold mb-1">Development Areas</h4>
                    <ul className="text-sm list-disc pl-5 space-y-1">
                      {getRadarChartData()
                        .sort((a, b) => a.Others - b.Others)
                        .slice(0, 3)
                        .map((item, i) => (
                          <li key={i}>{item.category} ({item.Others.toFixed(1)})</li>
                        ))
                      }
                    </ul>
                  </div>
                  
                  <div className="p-3 border border-gray-100 rounded-md bg-gray-50">
                    <h4 className="text-sm font-semibold mb-1">Largest Self-Others Gaps</h4>
                    <ul className="text-sm list-disc pl-5 space-y-1">
                      {getRadarChartData()
                        .map(item => ({ ...item, gap: Math.abs((item.Self || 0) - item.Others) }))
                        .sort((a, b) => b.gap - a.gap)
                        .slice(0, 3)
                        .map((item, i) => (
                          <li key={i}>
                            {item.category} ({(item.Self || 0) > item.Others ? 'Self +' : 'Others +'}{item.gap.toFixed(1)})
                          </li>
                        ))
                      }
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="table" className="space-y-4">
          <div className="flex items-center">
            <h3 className="text-lg font-medium">Rating Details by Relationship</h3>
            <TooltipProvider>
              <UITooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="ml-2">
                    <Info className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">
                    This table shows a detailed breakdown of ratings across different relationship types for each competency and question.
                  </p>
                </TooltipContent>
              </UITooltip>
            </TooltipProvider>
          </div>
          
          <Card>
            <CardContent className="p-6">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[400px]">Competency / Question</TableHead>
                      <TableHead className="text-center bg-purple-50">Self</TableHead>
                      <TableHead className="text-center bg-blue-50">Manager</TableHead>
                      <TableHead className="text-center bg-green-50">Peer</TableHead>
                      <TableHead className="text-center bg-amber-50">Direct Report</TableHead>
                      <TableHead className="text-center bg-slate-50">Others</TableHead>
                      <TableHead className="text-center bg-gray-50">Gap</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {/* Group questions by category */}
                    {Array.from(new Set(report.questionDetails.map(q => q.category)))
                      .filter(category => category && category.trim() !== '')
                      .sort()
                      .map(category => {
                        const questionsInCategory = report.questionDetails.filter(q => q.category === category);
                        
                        // Calculate category averages
                        const categorySelfAvg = questionsInCategory.reduce((sum, q) => sum + (q.selfRating || 0), 0) / questionsInCategory.length;
                        
                        const relationshipAverages = {
                          manager: calculateRelationshipAverage(questionsInCategory, 'manager'),
                          peer: calculateRelationshipAverage(questionsInCategory, 'peer'),
                          direct_report: calculateRelationshipAverage(questionsInCategory, 'direct_report'),
                          other: calculateRelationshipAverage(questionsInCategory, 'other'),
                        };
                        
                        const categoryOthersAvg = questionsInCategory.reduce((sum, q) => sum + q.averageRating, 0) / questionsInCategory.length;
                        const categoryGap = categorySelfAvg - categoryOthersAvg;
                        
                        // Functions to determine cell styling based on rating value
                        const getSelfCellStyle = (rating: number) => {
                          if (rating >= 4.5) return "bg-purple-200 font-semibold";
                          if (rating >= 4) return "bg-purple-100 font-medium";
                          if (rating <= 2) return "bg-purple-50 text-gray-500";
                          return "bg-purple-50";
                        };
                        
                        const getManagerCellStyle = (rating: number) => {
                          if (rating >= 4.5) return "bg-blue-200 font-semibold";
                          if (rating >= 4) return "bg-blue-100 font-medium";
                          if (rating <= 2) return "bg-blue-50 text-gray-500";
                          return "bg-blue-50";
                        };
                        
                        const getPeerCellStyle = (rating: number) => {
                          if (rating >= 4.5) return "bg-green-200 font-semibold";
                          if (rating >= 4) return "bg-green-100 font-medium";
                          if (rating <= 2) return "bg-green-50 text-gray-500";
                          return "bg-green-50";
                        };
                        
                        const getDirectReportCellStyle = (rating: number) => {
                          if (rating >= 4.5) return "bg-amber-200 font-semibold";
                          if (rating >= 4) return "bg-amber-100 font-medium";
                          if (rating <= 2) return "bg-amber-50 text-gray-500";
                          return "bg-amber-50";
                        };
                        
                        const getOthersCellStyle = (rating: number) => {
                          if (rating >= 4.5) return "bg-slate-200 font-semibold";
                          if (rating >= 4) return "bg-slate-100 font-medium";
                          if (rating <= 2) return "bg-slate-50 text-gray-500";
                          return "bg-slate-50";
                        };
                        
                        // Function to style the gap cell
                        const getGapCellStyle = (gap: number) => {
                          if (gap > 1.5) return "bg-yellow-200 font-semibold text-yellow-800";
                          if (gap > 0.5) return "bg-yellow-100 font-medium text-yellow-700";
                          if (gap < -1.5) return "bg-blue-200 font-semibold text-blue-800";
                          if (gap < -0.5) return "bg-blue-100 font-medium text-blue-700";
                          return "bg-gray-50";
                        };
                        
                        return (
                          <React.Fragment key={category}>
                            {/* Category header row */}
                            <TableRow className="bg-gray-100 hover:bg-gray-200">
                              <TableCell className="font-semibold">{category}</TableCell>
                              <TableCell className={`text-center font-medium ${getSelfCellStyle(categorySelfAvg)}`}>{categorySelfAvg.toFixed(1)}</TableCell>
                              <TableCell className={`text-center font-medium ${getManagerCellStyle(relationshipAverages.manager)}`}>{relationshipAverages.manager.toFixed(1)}</TableCell>
                              <TableCell className={`text-center font-medium ${getPeerCellStyle(relationshipAverages.peer)}`}>{relationshipAverages.peer.toFixed(1)}</TableCell>
                              <TableCell className={`text-center font-medium ${getDirectReportCellStyle(relationshipAverages.direct_report)}`}>{relationshipAverages.direct_report.toFixed(1)}</TableCell>
                              <TableCell className={`text-center font-medium ${getOthersCellStyle(categoryOthersAvg)}`}>{categoryOthersAvg.toFixed(1)}</TableCell>
                              <TableCell className={`text-center font-medium ${getGapCellStyle(categoryGap)}`}>
                                {categoryGap > 0 ? '+' : ''}{categoryGap.toFixed(1)}
                              </TableCell>
                            </TableRow>
                            
                            {/* Question rows for this category */}
                            {questionsInCategory.map(question => {
                              const selfRating = question.selfRating || 0;
                              const managerRating = calculateRelationshipRating(question, 'manager');
                              const peerRating = calculateRelationshipRating(question, 'peer');
                              const directReportRating = calculateRelationshipRating(question, 'direct_report');
                              const otherRating = calculateRelationshipRating(question, 'other');
                              // Calculate "Other" type ratings (those that don't fit the main categories)
                              const otherTypeRating = question.relationshipRatings?.filter(r => 
                                r.relationship !== 'peer' && 
                                r.relationship !== 'manager' && 
                                r.relationship !== 'direct_report' && 
                                r.relationship !== 'self').length
                                ? (question.relationshipRatings?.filter(r => 
                                    r.relationship !== 'peer' && 
                                    r.relationship !== 'manager' && 
                                    r.relationship !== 'direct_report' && 
                                    r.relationship !== 'self')
                                    .reduce((sum, r) => sum + r.rating, 0) / 
                                    question.relationshipRatings?.filter(r => 
                                      r.relationship !== 'peer' && 
                                      r.relationship !== 'manager' && 
                                      r.relationship !== 'direct_report' && 
                                      r.relationship !== 'self').length)
                                : 0;
                              const gap = selfRating - otherTypeRating;
                              
                              return (
                                <TableRow key={question.questionId} className="hover:bg-gray-50">
                                  <TableCell className="text-sm">{question.question}</TableCell>
                                  <TableCell className={`text-center ${getSelfCellStyle(selfRating)}`}>{selfRating > 0 ? selfRating.toFixed(1) : '-'}</TableCell>
                                  <TableCell className={`text-center ${getManagerCellStyle(managerRating)}`}>{managerRating > 0 ? managerRating.toFixed(1) : '-'}</TableCell>
                                  <TableCell className={`text-center ${getPeerCellStyle(peerRating)}`}>{peerRating > 0 ? peerRating.toFixed(1) : '-'}</TableCell>
                                  <TableCell className={`text-center ${getDirectReportCellStyle(directReportRating)}`}>{directReportRating > 0 ? directReportRating.toFixed(1) : '-'}</TableCell>
                                  <TableCell className={`text-center ${getOthersCellStyle(otherTypeRating)}`}>{otherTypeRating > 0 ? otherTypeRating.toFixed(1) : '-'}</TableCell>
                                  <TableCell className={`text-center ${getGapCellStyle(gap)}`}>
                                    {gap > 0 ? '+' : ''}{gap.toFixed(1)}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </React.Fragment>
                        );
                      })
                    }
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
          
          {/* Legend for the table */}
          <div className="flex flex-wrap gap-3 items-center mt-4 text-sm">
            <span className="font-medium">Legend:</span>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-purple-100 mr-1 rounded-sm"></div>
              <span>Self</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-blue-100 mr-1 rounded-sm"></div>
              <span>Manager</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-green-100 mr-1 rounded-sm"></div>
              <span>Peer</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-amber-100 mr-1 rounded-sm"></div>
              <span>Direct Report</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-yellow-100 mr-1 rounded-sm"></div>
              <span>Positive Gap</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-blue-100 mr-1 rounded-sm"></div>
              <span>Negative Gap</span>
            </div>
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