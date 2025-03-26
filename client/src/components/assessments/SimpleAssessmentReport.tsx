import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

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
      comments?: string;
    }[];
  }[];
  relationshipBreakdown?: {
    relationship: string;
    count: number;
    averageScore: number;
  }[];
  comments?: string[];
};

type SimpleAssessmentReportProps = {
  report: ReportData;
  onDownload: () => void;
  isDownloading: boolean;
};

// Function to format relationship type for display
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

export function SimpleAssessmentReport({ report, onDownload, isDownloading }: SimpleAssessmentReportProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  
  // Make sure we have question details
  if (!report.questionDetails || report.questionDetails.length === 0) {
    return <div className="p-8 text-center">No question data available for this report.</div>;
  }
  
  const questions = report.questionDetails;
  const currentQuestion = questions[currentQuestionIndex];
  
  // Navigate to previous/next question
  const goToPrevious = () => {
    setCurrentQuestionIndex(prev => 
      prev > 0 ? prev - 1 : questions.length - 1
    );
  };
  
  const goToNext = () => {
    setCurrentQuestionIndex(prev => 
      prev < questions.length - 1 ? prev + 1 : 0
    );
  };
  
  // Process relationship ratings for the current question
  const getQuestionChartData = () => {
    const selfRating = currentQuestion.selfRating || 0;
    
    // Initialize with self rating
    const chartData = {
      name: "Rating",
      Self: selfRating
    };
    
    // Track relationship data and counts for calculating averages
    const relationshipData: { [key: string]: number } = {};
    const relationshipCounts: { [key: string]: number } = {};
    
    // Process relationships if available
    if (currentQuestion.relationshipRatings && currentQuestion.relationshipRatings.length > 0) {
      console.log("Processing relationship ratings:", currentQuestion.relationshipRatings);
      
      // Group ratings by relationship type
      currentQuestion.relationshipRatings.forEach(r => {
        if (r.relationship === 'self') return; // Skip self ratings
        
        const formattedRelationship = formatRelationship(r.relationship);
        if (!relationshipData[formattedRelationship]) {
          relationshipData[formattedRelationship] = 0;
          relationshipCounts[formattedRelationship] = 0;
        }
        
        relationshipData[formattedRelationship] += r.rating;
        relationshipCounts[formattedRelationship]++;
      });
      
      // Calculate averages
      Object.keys(relationshipData).forEach(relationship => {
        if (relationshipCounts[relationship] > 0) {
          relationshipData[relationship] = parseFloat((relationshipData[relationship] / relationshipCounts[relationship]).toFixed(1));
        } else {
          // If no data for this relationship type, remove it so it doesn't show in chart
          delete relationshipData[relationship];
        }
      });
    } else {
      console.log("No relationship ratings found for question:", currentQuestion.questionId);
    }
    
    // Ensure common relationship types are included for consistency in the chart
    const commonRelationships = ['Peer', 'Manager', 'Direct Report'];
    commonRelationships.forEach(rel => {
      if (!relationshipData[rel] && currentQuestion.averageRating > 0) {
        // If we're missing data for a common relationship but have other ratings,
        // mark it as 0 so it appears in the chart but shows no rating
        relationshipData[rel] = 0;
      }
    });
    
    // For debugging
    console.log("Chart data:", {
      selfRating,
      relationshipData,
      relationshipCounts
    });
    
    // Create the chart data array with a single item
    return [{
      name: "Rating",
      Self: selfRating,
      ...relationshipData
    }];
  };
  
  const chartData = getQuestionChartData();
  
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold mb-2">{currentQuestion.question}</h2>
          <div className="flex items-center space-x-2">
            <Badge className="text-md px-2 py-1 mt-1">{currentQuestion.category}</Badge>
            <p className="text-sm text-muted-foreground mt-1">
              Question {currentQuestionIndex + 1} of {questions.length}
            </p>
          </div>
        </div>
        <Button 
          onClick={onDownload} 
          disabled={isDownloading}
          className="gap-2"
        >
          {isDownloading ? 'Downloading...' : (
            <>
              <Download className="h-4 w-4" />
              Download Report
            </>
          )}
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Overall Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-bold mb-2">{report.summary.overallScore.toFixed(1)}</div>
            <p className="text-sm text-muted-foreground">out of 5.0</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Responses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-bold mb-2">{report.summary.completedResponses}</div>
            <p className="text-sm text-muted-foreground">out of {report.summary.completedResponses + report.summary.pendingResponses} invited</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Questions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-bold mb-2">{questions.length}</div>
            <p className="text-sm text-muted-foreground">across {Array.from(new Set(questions.map(q => q.category))).length} competencies</p>
          </CardContent>
        </Card>
      </div>
      
      {/* Question-by-question detailed view */}
      <Card>
        <CardHeader className="pb-0 border-b">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <ChevronLeft className="h-5 w-5 cursor-pointer" onClick={goToPrevious} />
              <div className="text-sm font-medium">
                Question {currentQuestionIndex + 1} of {questions.length}
              </div>
              <ChevronRight className="h-5 w-5 cursor-pointer" onClick={goToNext} />
            </div>
          </div>
          {/* Question prominently displayed */}
          <CardTitle className="text-xl mt-4 mb-2">{currentQuestion.question}</CardTitle>
          <div className="mb-2">
            <Badge variant="outline" className="text-md font-semibold">{currentQuestion.category}</Badge>
          </div>
        </CardHeader>
        
        <CardContent className="pt-6">
          {/* Main Title for the chart */}
          <div className="text-center mb-4">
            <h3 className="text-xl font-medium">Rating Comparison</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Competency: <span className="font-medium">{currentQuestion.category}</span>
            </p>
          </div>
          
          {/* Bar chart comparing ratings by relationship */}
          <div className="w-full h-[300px] bg-white rounded-lg mb-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 5]} />
                <Tooltip formatter={(value) => typeof value === 'number' ? value.toFixed(1) : value} />
                <Legend />
                <Bar dataKey="Self" fill="#8884d8" name="Self" />
                <Bar dataKey="Peer" fill="#82ca9d" name="Peer" />
                <Bar dataKey="Manager" fill="#ffc658" name="Manager" />
                <Bar dataKey="Direct Report" fill="#ff8042" name="Direct Report" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          
          {/* Feedback Section */}
          <div className="mt-6 border-t pt-4">
            <h4 className="text-lg font-semibold mb-3">Feedback from Respondents</h4>
            <div className="space-y-4">
              {currentQuestion.relationshipRatings && currentQuestion.relationshipRatings
                .filter(r => r.relationship !== 'self' && r.comments)
                .map((response, index) => (
                  <div key={index} className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <div className="font-medium">{formatRelationship(response.relationship)}</div>
                      <Badge variant={response.rating >= 4 ? "default" : response.rating >= 3 ? "outline" : "destructive"}>
                        Rating: {response.rating.toFixed(1)}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-700">{response.comments || "No additional comments provided."}</p>
                  </div>
                ))}
              
              {(!currentQuestion.relationshipRatings || 
                !currentQuestion.relationshipRatings.some(r => r.relationship !== 'self' && r.comments)) && (
                <div className="text-center py-4 text-gray-500">
                  No written feedback provided for this question.
                </div>
              )}
            </div>
          </div>
          
          {/* Navigation buttons */}
          <div className="flex justify-between items-center mt-6">
            <Button 
              variant="outline" 
              onClick={goToPrevious}
              className="gap-2"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous Question
            </Button>
            
            <Button 
              variant="outline" 
              onClick={goToNext}
              className="gap-2"
            >
              Next Question
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          
          {/* Response statistics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-8">
            <div>
              <h4 className="text-sm font-semibold mb-2">Rating Comparison</h4>
              <div className="space-y-3">
                <div className="flex items-center">
                  <div className="w-32 text-sm">Self Rating:</div>
                  <div className="flex items-center">
                    <div className="bg-purple-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                      {currentQuestion.selfRating?.toFixed(1) || 'N/A'}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Your self-assessment
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center">
                  <div className="w-32 text-sm">Others' Average:</div>
                  <div className="flex items-center">
                    <div className="bg-green-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                      {currentQuestion.averageRating.toFixed(1)}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Average from all respondents
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center">
                  <div className="w-32 text-sm">Gap:</div>
                  <div className="flex items-center">
                    <div className={`${
                      (currentQuestion.selfRating || 0) > currentQuestion.averageRating
                        ? "bg-yellow-200" 
                        : (currentQuestion.selfRating || 0) < currentQuestion.averageRating
                          ? "bg-blue-200"
                          : "bg-gray-200"
                      } h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2`}>
                      {currentQuestion.selfRating 
                        ? ((currentQuestion.selfRating - currentQuestion.averageRating) > 0 ? '+' : '') + 
                          (currentQuestion.selfRating - currentQuestion.averageRating).toFixed(1)
                        : 'N/A'
                      }
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {(currentQuestion.selfRating || 0) > currentQuestion.averageRating
                        ? "You rated higher than others"
                        : (currentQuestion.selfRating || 0) < currentQuestion.averageRating
                          ? "Others rated higher than you"
                          : "Ratings match"
                      }
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="text-sm font-semibold mb-2">Response Distribution</h4>
              <div className="flex items-end space-x-1 h-24">
                {[1, 2, 3, 4, 5].map(rating => {
                  const count = currentQuestion.responseCounts[rating] || 0;
                  const total = Object.values(currentQuestion.responseCounts).reduce((sum, c) => sum + c, 0);
                  const percentage = total > 0 ? (count / total) * 100 : 0;
                  
                  return (
                    <div 
                      key={rating}
                      className="h-full flex flex-col justify-end items-center"
                      style={{ width: '20%' }}
                    >
                      <div 
                        className={`w-full ${
                          rating === 1 ? 'bg-red-200' :
                          rating === 2 ? 'bg-orange-200' :
                          rating === 3 ? 'bg-yellow-200' :
                          rating === 4 ? 'bg-lime-200' :
                          'bg-green-200'
                        } rounded-t relative`}
                        style={{ 
                          height: `${Math.max(percentage, 5)}%`,
                          minHeight: count > 0 ? '16px' : '0'
                        }}
                      >
                        {count > 0 && (
                          <span className="absolute top-0 left-0 right-0 -mt-5 text-xs text-center">
                            {count}
                          </span>
                        )}
                      </div>
                      <div className="text-xs mt-1">{rating}</div>
                    </div>
                  );
                })}
              </div>
              <div className="text-xs text-center mt-2 text-muted-foreground">
                Rating scale: 1 (lowest) to 5 (highest)
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}