import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, ChevronDownIcon, ChevronUpIcon, FileTextIcon } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { formatDistanceToNow } from "date-fns";
import { queryClient } from "../lib/queryClient";

// Define interfaces for the reports
interface S3Report {
  key: string;
  fileName: string;
  lastModified: string;
  size: number;
  url: string;
  summary?: string;
}

// API Response interface
interface S3ReportsResponse {
  success: boolean;
  data: S3Report[];
}

const ReportsPage: React.FC = () => {
  const { toast } = useToast();
  const userId = 21; // Default to the current user
  const [expandedReports, setExpandedReports] = useState<Record<string, boolean>>({});

  // Fetch S3 reports
  const {
    data: s3Reports = { success: false, data: [] } as S3ReportsResponse,
    isLoading: isLoadingS3Reports,
    error: s3ReportsError,
  } = useQuery<S3ReportsResponse>({
    queryKey: [`/api/s3-reports/${userId}`],
  });

  // Handle opening a report
  const openReport = (url: string) => {
    window.open(url, "_blank");
  };

  // Toggle summary expansion
  const toggleSummaryExpansion = (reportKey: string) => {
    setExpandedReports(prev => ({
      ...prev,
      [reportKey]: !prev[reportKey]
    }));
  };

  // Format file size for display
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    else if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + " KB";
    else if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + " MB";
    else return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return formatDistanceToNow(date, { addSuffix: true });
    } catch (error) {
      return "Unknown date";
    }
  };

  // Function to truncate text with character count
  const truncateText = (text: string, maxLength: number = 200) => {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + "...";
  };

  // Render a skeleton loader while reports are loading
  const renderSkeletonLoader = () => (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <Card key={i} className="mb-4">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-5 w-24" />
            </div>
          </CardHeader>
          <CardContent className="pb-2">
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-20 w-full mt-3" />
          </CardContent>
          <CardFooter>
            <Skeleton className="h-9 w-32" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );

  // Render assessment reports
  const renderReports = () => {
    if (isLoadingS3Reports) {
      return renderSkeletonLoader();
    }

    if (s3ReportsError) {
      return (
        <div className="text-center p-4 border rounded-md bg-red-50 text-red-600">
          <p>Error loading reports. Please try again later.</p>
        </div>
      );
    }

    if (!s3Reports?.data || s3Reports.data.length === 0) {
      return (
        <div className="text-center p-8 border rounded-md">
          <FileTextIcon className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
          <h3 className="text-lg font-medium">No reports found</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Assessment reports will appear here once they've been generated.
          </p>
        </div>
      );
    }

    // Sample report summaries (in a real application, these would come from the API)
    const sampleSummaries: Record<string, string> = {
      // Add sample summaries with report keys
      "assessment-reports/leadership-360-april-2025.pdf": 
        "This 360-degree leadership assessment report evaluates key competencies including strategic thinking, people management, and communication skills. The assessment indicates strong performance in strategic planning and decision making, with opportunities for growth in delegation and team empowerment. The report includes feedback from 12 respondents across peers, direct reports, and senior leadership, providing a comprehensive view of leadership effectiveness.",
      "assessment-reports/technical-skills-q1-2025.pdf": 
        "This technical skills assessment evaluates proficiency in cloud architecture, software development, and data analysis. Results show advanced capabilities in cloud infrastructure design and implementation, with strong understanding of scalability principles. Areas for development include deepening knowledge of emerging container orchestration technologies and enhancing data visualization skills. The report highlights specific learning paths to address these skill gaps.",
      "assessment-reports/360-feedback-march-2025.pdf": 
        "Comprehensive 360-degree feedback collected from 15 colleagues across departments. The assessment reveals exceptional strengths in project management, stakeholder communication, and problem-solving. Development opportunities exist in delegating responsibilities and providing more regular feedback to team members. The report includes specific action recommendations and suggests mentor relationships to accelerate growth in identified areas."
    };

    return (
      <div className="space-y-4">
        {s3Reports.data.map((report: S3Report) => {
          // Assign sample summary for demo purposes (would come from API in real implementation)
          const reportSummary = sampleSummaries[report.key] || 
            "This assessment report provides a comprehensive evaluation of skills, competencies, and performance metrics. The analysis includes strengths, development areas, and recommended learning paths for improvement.";
          
          const isExpanded = expandedReports[report.key] || false;
          const displaySummary = isExpanded ? reportSummary : truncateText(reportSummary, 150);

          return (
            <Card key={report.key} className="mb-4 hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{report.fileName}</CardTitle>
                  <Badge variant="secondary">
                    {formatFileSize(report.size)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pb-2">
                <div className="flex items-center text-sm text-muted-foreground mb-3">
                  <CalendarIcon className="mr-1 h-4 w-4" />
                  <span>Last updated {formatDate(report.lastModified)}</span>
                </div>
                
                {/* Report Summary with Show More/Less Toggle */}
                {reportSummary && (
                  <div className="mt-3">
                    <h4 className="text-sm font-medium mb-1">Summary:</h4>
                    <div className="text-sm text-muted-foreground">
                      {displaySummary}
                    </div>
                    {reportSummary.length > 150 && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="mt-1 h-6 px-2 text-xs" 
                        onClick={() => toggleSummaryExpansion(report.key)}
                      >
                        {isExpanded ? 
                          <><ChevronUpIcon className="h-3 w-3 mr-1" /> Show Less</> : 
                          <><ChevronDownIcon className="h-3 w-3 mr-1" /> Show More</>
                        }
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <Button 
                  onClick={() => openReport(report.url)} 
                  className="flex items-center gap-2"
                >
                  <FileTextIcon className="h-4 w-4" /> View Report
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    );
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto p-4 max-w-4xl">
        <h1 className="text-2xl font-bold mb-6">Assessment Reports</h1>
        <div className="mb-6">
          <p className="text-muted-foreground">
            View and download your assessment reports. These reports provide insights into your skills, competencies, and development areas.
          </p>
        </div>
        {renderReports()}
      </div>
    </DashboardLayout>
  );
};

export default ReportsPage;