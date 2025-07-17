import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, ChevronDownIcon, ChevronUpIcon, FileTextIcon, InfoIcon } from "lucide-react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { formatDistanceToNow } from "date-fns";

// Define interfaces
interface S3Report {
  key: string;
  fileName: string;
  lastModified: string;
  size: number;
  url: string;
}

interface AssessmentReportSummary {
  id: number;
  assessmentId: number;
  assessmentName: string;
  assessmentAssignmentId: number;
  reportUrl: string | null;
  reportData: any;
  reportType: string;
  formattedSummary: {
    overallScore: string;
    responseRate: string;
    responses: string;
    topStrengths: string[];
    topDevelopmentAreas: string[];
  };
  generatedAt: string;
}

// API Response interfaces
interface S3ReportsResponse {
  success: boolean;
  data: S3Report[];
}

interface AssessmentReportSummariesResponse {
  success: boolean;
  data: AssessmentReportSummary[];
}

// Combined report type that merges S3 report with its database summary
interface EnhancedReport extends S3Report {
  reportSummary?: AssessmentReportSummary["formattedSummary"] | null;
  assessmentName?: string;
  reportType?: string;
  generatedAt?: string;
}

const ReportsPage: React.FC = () => {
  const { toast } = useToast();
  const userId = 21; // Default to the current user
  const [expandedReports, setExpandedReports] = useState<Record<string, boolean>>({});
  const [enhancedReports, setEnhancedReports] = useState<EnhancedReport[]>([]);

  // Fetch S3 reports
  const {
    data: s3Reports = { success: false, data: [] } as S3ReportsResponse,
    isLoading: isLoadingS3Reports,
    error: s3ReportsError,
  } = useQuery<S3ReportsResponse>({
    queryKey: [`/api/s3-reports/${userId}`],
  });

  // Fetch assessment report summaries from database
  const {
    data: reportSummaries = { success: false, data: [] } as AssessmentReportSummariesResponse,
    isLoading: isLoadingSummaries,
    error: summariesError,
  } = useQuery<AssessmentReportSummariesResponse>({
    queryKey: [`/api/assessment-report-summaries/${userId}`],
  });

  // Combine S3 reports with their database summaries
  useEffect(() => {
    if (s3Reports.success && s3Reports.data && reportSummaries.success && reportSummaries.data) {
      const enhanced: EnhancedReport[] = s3Reports.data.map(s3Report => {
        // Extract report ID from filename pattern or other means to match with database records
        const dbSummary = reportSummaries.data.find(summary => 
          // Match by URL if available, otherwise try other patterns
          (summary.reportUrl && s3Report.url === summary.reportUrl) ||
          // As a fallback, attempt filename matching
          s3Report.fileName.includes(summary.assessmentId.toString())
        );

        return {
          ...s3Report,
          reportSummary: dbSummary?.formattedSummary || null,
          assessmentName: dbSummary?.assessmentName,
          reportType: dbSummary?.reportType,
          generatedAt: dbSummary?.generatedAt
        };
      });

      setEnhancedReports(enhanced);
    }
  }, [s3Reports, reportSummaries]);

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

  // Format summary object into readable text
  const formatSummary = (formattedSummary: any): string => {
    if (!formattedSummary) return "No summary available for this report.";
    
    let summaryText = "";
    
    if (formattedSummary.overallScore) {
      summaryText += `Overall Score: ${formattedSummary.overallScore}. `;
    }
    
    if (formattedSummary.responseRate) {
      summaryText += `Response Rate: ${formattedSummary.responseRate}. `;
    }
    
    if (formattedSummary.responses) {
      summaryText += `${formattedSummary.responses} `;
    }
    
    if (formattedSummary.topStrengths && formattedSummary.topStrengths.length > 0) {
      summaryText += `\nTop Strengths: ${formattedSummary.topStrengths.join(", ")}. `;
    }
    
    if (formattedSummary.topDevelopmentAreas && formattedSummary.topDevelopmentAreas.length > 0) {
      summaryText += `\nDevelopment Areas: ${formattedSummary.topDevelopmentAreas.join(", ")}.`;
    }
    
    return summaryText;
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
    if (isLoadingS3Reports || isLoadingSummaries) {
      return renderSkeletonLoader();
    }

    if (s3ReportsError || summariesError) {
      return (
        <div className="text-center p-4 border rounded-md bg-red-50 text-red-600">
          <p>Error loading reports. Please try again later.</p>
        </div>
      );
    }

    if (!enhancedReports || enhancedReports.length === 0) {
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

    return (
      <div className="space-y-4">
        {enhancedReports.map((report) => {
          // Format the report summary if available, otherwise use a default message
          const formattedSummary = report.reportSummary 
            ? formatSummary(report.reportSummary)
            : "This assessment report provides insights into your skills and competencies. View the full report for detailed analysis and development recommendations.";
          
          const isExpanded = expandedReports[report.key] || false;
          const displaySummary = isExpanded ? formattedSummary : truncateText(formattedSummary, 150);

          return (
            <Card key={report.key} className="mb-4 hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">
                      {report.fileName}
                    </CardTitle>
                    {report.assessmentName && (
                      <p className="text-sm text-muted-foreground">
                        {report.assessmentName}
                      </p>
                    )}
                  </div>
                  <Badge variant="secondary">
                    {formatFileSize(report.size)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pb-2">
                <div className="flex items-center text-sm text-muted-foreground mb-3">
                  <CalendarIcon className="mr-1 h-4 w-4" />
                  <span>
                    {report.generatedAt 
                      ? `Generated ${formatDate(report.generatedAt)}`
                      : `Updated ${formatDate(report.lastModified)}`
                    }
                  </span>
                </div>
                
                {/* Report Summary with Show More/Less Toggle */}
                <div className="mt-3">
                  <h4 className="text-sm font-medium mb-1">Summary:</h4>
                  <div className="text-sm text-muted-foreground whitespace-pre-line">
                    {displaySummary}
                  </div>
                  {formattedSummary.length > 150 && (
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
    <ModernDashboardLayout>
      <div className="container mx-auto p-4 max-w-4xl">
        <h1 className="text-2xl font-bold mb-6">Assessment Reports</h1>
        <div className="mb-6">
          <p className="text-muted-foreground">
            View and download your assessment reports. These reports provide insights into your skills, competencies, and development areas.
          </p>
        </div>
        {renderReports()}
      </div>
    </ModernDashboardLayout>
  );
};

export default ReportsPage;