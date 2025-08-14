import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { FileText, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Fixed download demo
export default function AssessmentDownloadDemo() {
  const { toast } = useToast();
  const { id } = useParams();
  const assignmentId = parseInt(id || "0");
  const [, setLocation] = useLocation();
  
  // The fixed download mutation with improved handling
  const downloadReportMutation = useMutation({
    mutationFn: async () => {
      const url = `/api/assessments-360/assignments/${assignmentId}/report/download`;
      console.log("Downloading report from URL:", url);
      return apiRequest(
        url,
        {
          method: "GET",
          headers: { Accept: "application/json" }
        });
    },
    onSuccess: (response) => {
      console.log("Download API response:", response);
      
      // First check format with data.url
      if (response?.data?.url) {
        console.log("Opening URL from data.url:", response.data.url);
        window.open(response.data.url, "_blank");
        return;
      }
      
      // Then check top-level url
      if (response?.url) {
        console.log("Opening URL from top level:", response.url);
        window.open(response.url, "_blank");
        return;
      }
      
      // If neither format is present, check nested structures
      if (typeof response === 'object') {
        // Try all possible paths for URL
        for (const key of Object.keys(response)) {
          if (typeof response[key] === 'string' && response[key].startsWith('http')) {
            console.log(`Found URL at key "${key}":`, response[key]);
            window.open(response[key], "_blank");
            return;
          }
          
          if (typeof response[key] === 'object' && response[key] !== null) {
            for (const nestedKey of Object.keys(response[key])) {
              if (typeof response[key][nestedKey] === 'string' && 
                  response[key][nestedKey].startsWith('http')) {
                console.log(`Found URL at nested path "${key}.${nestedKey}":`, response[key][nestedKey]);
                window.open(response[key][nestedKey], "_blank");
                return;
              }
            }
          }
        }
      }
      
      // If all else fails, show the error
      console.error("No URL found in response:", response);
      toast({
        title: "No report URL available",
        description: "The report could not be downloaded. Please try again later.",
        variant: "destructive",
      });
    },
    onError: (error: Error) => {
      console.error("Download error:", error);
      toast({
        title: "Failed to download report",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <DashboardLayout>
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Assessment Report Download Demo</h1>
        <p className="mb-6">Testing the fixed download functionality</p>
        <div className="flex space-x-4">
          <Button 
            variant="outline"
            onClick={() => setLocation(-1)}
          >
            Go Back
          </Button>
          <Button
            onClick={() => downloadReportMutation.mutate()}
            disabled={downloadReportMutation.isPending}
          >
            {downloadReportMutation.isPending ? (
              "Downloading..."
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Download Report
              </>
            )}
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}