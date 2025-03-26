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
    
    // Calculate average for each relationship type
    const relationshipData: { [key: string]: number } = {};
    
    if (currentQuestion.relationshipRatings && currentQuestion.relationshipRatings.length > 0) {
      // Group ratings by relationship type
      const relationshipGroups: { [key: string]: number[] } = {};
      
      currentQuestion.relationshipRatings.forEach(r => {
        if (!relationshipGroups[r.relationship]) {
          relationshipGroups[r.relationship] = [];
        }
        relationshipGroups[r.relationship].push(r.rating);
      });
      
      // Calculate average for each relationship type
      Object.entries(relationshipGroups).forEach(([relationship, ratings]) => {
        if (ratings.length > 0) {
          const sum = ratings.reduce((total, rating) => total + rating, 0);
          relationshipData[formatRelationship(relationship)] = sum / ratings.length;
        }
      });
    }
    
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
          <h2 className="text-2xl font-bold mb-2">Assessment Report</h2>
          <p className="text-muted-foreground">
            Response Rate: {report.summary.responseRate.toFixed(0)}% 
            ({report.summary.completedResponses} of {report.summary.completedResponses + report.summary.pendingResponses} responses)
          </p>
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
            <Badge variant="outline">{currentQuestion.category}</Badge>
            <div className="text-sm text-muted-foreground">
              Question {currentQuestionIndex + 1} of {questions.length}
            </div>
          </div>
          <CardTitle className="text-lg mt-2">{currentQuestion.question}</CardTitle>
        </CardHeader>
        
        <CardContent className="pt-6">
          {/* Bar chart comparing ratings by relationship */}
          <div className="w-full h-[300px] bg-white rounded-lg mb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 5]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Self" fill="#8884d8" />
                <Bar dataKey="Peer" fill="#82ca9d" />
                <Bar dataKey="Manager" fill="#ffc658" />
                <Bar dataKey="Direct Report" fill="#ff8042" />
              </BarChart>
            </ResponsiveContainer>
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