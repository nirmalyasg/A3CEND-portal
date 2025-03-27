import React, { useEffect, useState } from 'react';
import { SimpleAssessmentReport } from '@/components/assessments/SimpleAssessmentReport';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, AlertCircle, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { apiRequest } from '@/lib/queryClient';

export default function TestAssessmentReportPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [reportData, setReportData] = useState<any>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Load real assessment report data from our API when component mounts
  useEffect(() => {
    fetchRealData();
  }, []);
  
  const handleReload = () => {
    fetchRealData();
  };
  
  const fetchRealData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Use Ana Garcia's assessment report ID 1
      const response = await apiRequest('/api/assessment-reports/1');
      
      if (!response.success) {
        throw new Error(response.message || 'Failed to fetch assessment report');
      }
      
      console.log('Fetched assessment report:', response);
      
      // Extract the report data from the response
      const reportData = response.data.report_data;
      
      // Parse the report data if it's a string
      let parsedReportData;
      
      try {
        // Handle different data structures from the API
        if (typeof reportData === 'string') {
          console.log('Report data is a string, parsing JSON');
          parsedReportData = JSON.parse(reportData);
        } else {
          console.log('Report data is already an object');
          parsedReportData = reportData;
        }
        
        // Add additional validation to ensure we have all the required fields
        if (!parsedReportData.summary || !parsedReportData.questionDetails || !parsedReportData.categoryScores) {
          console.error('Invalid report data structure:', parsedReportData);
          throw new Error('The report data is missing required fields');
        }
        
        // Make sure questionDetails has proper question text for Q1
        if (parsedReportData.questionDetails && parsedReportData.questionDetails.length > 0) {
          const q1 = parsedReportData.questionDetails[0];
          
          console.log('First question in report:', q1);
          
          // Ensure the first question has text
          if (!q1.questionText && q1.question) {
            q1.questionText = q1.question;
          } else if (!q1.questionText && !q1.question) {
            // If neither exists, set a default based on competency
            q1.questionText = q1.competency 
              ? `Question about ${q1.competency}` 
              : "Question text will be loaded dynamically";
          }
        }
        
        console.log('Parsed and validated report data:', parsedReportData);
        
        // Set the report data in state
        setReportData(parsedReportData);
      } catch (err) {
        console.error('Error parsing or validating report data:', err);
        // Handle error safely regardless of type
        if (err instanceof Error) {
          setError(`Error with report data: ${err.message}`);
        } else {
          setError('Unknown error while processing report data');
        }
      }
      
    } catch (error) {
      console.error('Error fetching assessment report:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch assessment report');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleDownload = async () => {
    setIsDownloading(true);
    
    try {
      // For now, we'll just create a JSON download since the PDF endpoint may not exist
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reportData, null, 2));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", "assessment-report.json");
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
      
    } catch (error) {
      console.error('Error downloading report:', error);
      
      // Error handling already creates a fallback download
    } finally {
      setIsDownloading(false);
    }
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
            <CardTitle>Assessment Report Viewer</CardTitle>
            <CardDescription>
              Viewing assessment report data from the database for Ana Garcia (User ID: 21).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error ? (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {error}
                </AlertDescription>
              </Alert>
            ) : null}
            
            <Button onClick={handleReload} className="mr-2">Reload Data</Button>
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