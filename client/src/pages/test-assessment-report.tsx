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
      const parsedReportData = typeof reportData === 'string' 
        ? JSON.parse(reportData) 
        : reportData;
        
      console.log('Parsed report data:', parsedReportData);
        
      // Set the report data in state
      setReportData(parsedReportData);
      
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