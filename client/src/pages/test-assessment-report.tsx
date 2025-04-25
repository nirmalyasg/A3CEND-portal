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
      // Use assignment ID 1 for real-time report generation
      // This directly uses responses from the assessment_responses table
      const response = await apiRequest('/api/assessment-reports/realtime/1');
      
      if (!response.success) {
        throw new Error(response.message || 'Failed to fetch real-time assessment report');
      }
      
      console.log('Fetched real-time assessment report:', response);
      
      // Log the full response to see its structure
      console.log('Full API response structure:', Object.keys(response.data));
      
      // Extract the report data from the response
      // The API might return different structures, so we need to handle all cases
      let reportData;
      
      if (response.data.reportData) {
        reportData = response.data.reportData;
        console.log('Found reportData property in response');
      } else if (response.data.report_data) {
        reportData = response.data.report_data;
        console.log('Found report_data property in response');
      } else {
        // Check if the response itself has the expected structure
        if (response.data.summary && response.data.questionDetails) {
          reportData = response.data;
          console.log('Using response.data directly as report data');
        } else {
          console.error('Could not find report data in response:', response.data);
          throw new Error('Report data not found in API response');
        }
      }
      
      // Parse the report data if it's a string
      let parsedReportData;
      
      try {
        // Handle different data structures from the API
        if (typeof reportData === 'string') {
          console.log('Report data is a string, parsing JSON');
          parsedReportData = JSON.parse(reportData);
        } else if (reportData?.reportData) {
          console.log('Found reportData property in the object');
          parsedReportData = reportData.reportData;
        } else {
          console.log('Using report data directly');
          parsedReportData = reportData;
        }
        
        console.log('Report data structure:', parsedReportData ? Object.keys(parsedReportData) : 'null');
        
        // Add additional validation to ensure we have all the required fields
        if (!parsedReportData) {
          console.error('Report data is null');
          throw new Error('The report data is missing or null');
        }
        
        // Initialize required structures if they don't exist
        if (!parsedReportData.summary) {
          console.log('Creating default summary structure');
          parsedReportData.summary = {
            overallScore: 0,
            responseRate: 0,
            completedResponses: 0,
            pendingResponses: 0,
            topStrengths: [],
            topDevelopmentAreas: []
          };
        }
        
        if (!parsedReportData.questionDetails) {
          console.log('No question details found, initializing empty array');
          parsedReportData.questionDetails = [];
        }
        
        if (!parsedReportData.categoryScores) {
          console.log('No category scores found, initializing empty array');
          parsedReportData.categoryScores = [];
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
      // Try to use our new static PDF endpoint for the test user (ID 21)
      console.log('Opening static PDF download for user 21 with test data');
      
      // First try to get the user's active assessment assignment
      const assessmentAssignments = await apiRequest('/api/assessments/user/21');
      
      if (assessmentAssignments?.success && assessmentAssignments.data?.length > 0) {
        // Use the first assessment assignment ID for the PDF
        const assignmentId = assessmentAssignments.data[0].id;
        console.log(`Found assessment assignment ID ${assignmentId} for user 21`);
        
        // Open the PDF in a new tab
        window.open(`/api/assessment-reports/${assignmentId}/static-pdf`, "_blank");
      } else {
        // Fallback to JSON download if we can't find an assessment assignment
        console.log('No assessment assignments found, falling back to JSON download');
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reportData, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", "assessment-report.json");
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
      }
    } catch (error) {
      console.error('Error downloading report:', error);
      
      // Fall back to JSON download in case of error
      try {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reportData, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", "assessment-report.json");
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
      } catch (e) {
        console.error('Error during fallback download:', e);
      }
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