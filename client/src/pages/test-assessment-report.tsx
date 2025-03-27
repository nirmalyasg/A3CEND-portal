import React, { useEffect, useState } from 'react';
import { SimpleAssessmentReport } from '@/components/assessments/SimpleAssessmentReport';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

export default function TestAssessmentReportPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [reportData, setReportData] = useState<any>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  
  // Load sample assessment report data
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Sample data to test our component with proper structure
        const sampleData = {
          summary: {
            overallScore: 3.8,
            responseRate: 85,
            completedResponses: 6,
            pendingResponses: 1,
            topStrengths: ['Leadership', 'Communication', 'Strategic Thinking'],
            topDevelopmentAreas: ['Delegation', 'Time Management']
          },
          categoryScores: [
            { category: 'Leadership', selfScore: 4.2, othersScore: 3.9, gap: 0.3 },
            { category: 'Communication', selfScore: 3.8, othersScore: 4.1, gap: -0.3 },
            { category: 'Management', selfScore: 3.5, othersScore: 3.2, gap: 0.3 }
          ],
          questionDetails: [
            {
              questionId: 1,
              questionText: 'I set clear expectations for my team',
              competency: 'Leadership',
              category: 'Leadership',
              selfRating: 4,
              othersRating: 3.7,
              gap: 0.3,
              responseCounts: { 1: 0, 2: 1, 3: 1, 4: 3, 5: 1 },
              relationshipRatings: [
                { respondentId: 1, relationship: 'self', rating: 4, comments: 'I believe I set clear expectations.' },
                { respondentId: 2, relationship: 'manager', rating: 4, comments: 'Good job setting expectations.' },
                { respondentId: 3, relationship: 'peer', rating: 3, comments: 'Sometimes expectations could be clearer.' },
                { respondentId: 4, relationship: 'direct_report', rating: 4, comments: 'I always know what is expected of me.' }
              ]
            },
            {
              questionId: 2,
              questionText: 'I communicate effectively with stakeholders',
              competency: 'Communication',
              category: 'Communication',
              selfRating: 4,
              othersRating: 4.2,
              gap: -0.2,
              responseCounts: { 1: 0, 2: 0, 3: 1, 4: 4, 5: 1 },
              relationshipRatings: [
                { respondentId: 1, relationship: 'self', rating: 4, comments: 'I work hard to communicate effectively.' },
                { respondentId: 2, relationship: 'manager', rating: 5, comments: 'Excellent communication skills.' },
                { respondentId: 3, relationship: 'peer', rating: 4, comments: 'Good communication with stakeholders.' },
                { respondentId: 4, relationship: 'direct_report', rating: 4, comments: 'Clear and concise messages.' }
              ]
            },
            {
              questionId: 3,
              questionText: 'I delegate tasks appropriately',
              competency: 'Management',
              category: 'Management',
              selfRating: 3,
              othersRating: 2.8,
              gap: 0.2,
              responseCounts: { 1: 0, 2: 2, 3: 2, 4: 2, 5: 0 },
              relationshipRatings: [
                { respondentId: 1, relationship: 'self', rating: 3, comments: 'This is an area I need to improve.' },
                { respondentId: 2, relationship: 'manager', rating: 3, comments: 'Could delegate more often.' },
                { respondentId: 3, relationship: 'peer', rating: 2, comments: 'Sometimes takes on too much work.' },
                { respondentId: 4, relationship: 'direct_report', rating: 3, comments: 'Would like more delegation of tasks.' }
              ]
            }
          ],
          relationshipBreakdown: [
            { relationship: 'manager', count: 1, averageScore: 4.0 },
            { relationship: 'peer', count: 3, averageScore: 3.5 },
            { relationship: 'direct_report', count: 2, averageScore: 3.8 }
          ],
          comments: [
            'Great leadership overall!', 
            'Could improve on time management',
            'Excellent at building relationships'
          ]
        };
        
        // Simulate API loading delay
        setTimeout(() => {
          setReportData(sampleData);
          setIsLoading(false);
        }, 1000);
        
      } catch (error) {
        console.error('Error loading sample data:', error);
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, []);
  
  const handleDownload = () => {
    setIsDownloading(true);
    
    // Simulate download process
    setTimeout(() => {
      setIsDownloading(false);
      
      // Create a sample download of the report as JSON
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reportData, null, 2));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", "sample-assessment-report.json");
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
    }, 2000);
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="container px-4 py-8">
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading assessment report data...</span>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container px-4 py-8">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Test Assessment Report</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4">
              This is a test page to validate the SimpleAssessmentReport component with sample data.
            </p>
            <Button onClick={() => setIsLoading(true)} className="mr-2">Reload Data</Button>
          </CardContent>
        </Card>
        
        {reportData && (
          <SimpleAssessmentReport 
            report={reportData} 
            onDownload={handleDownload}
            isDownloading={isDownloading}
          />
        )}
      </div>
    </DashboardLayout>
  );
}