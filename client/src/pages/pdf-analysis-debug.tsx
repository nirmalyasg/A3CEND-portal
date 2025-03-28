import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, FileText, Award, CheckCircle, AlertTriangle } from "lucide-react";
import DashboardLayout from "@/components/layouts/dashboard-layout";

/**
 * A simplified page to debug PDF analysis functionality
 */
export default function PdfAnalysisDebug() {
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  const [rawResponse, setRawResponse] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setProcessingError(null);
      console.log("File selected:", e.target.files[0].name);
    }
  };

  const handleAnalyzeFile = async () => {
    console.log('handleAnalyzeFile called with file:', file?.name);
    if (!file) {
      setProcessingError('Please select a PDF file first');
      return;
    }

    setIsAnalyzing(true);
    setProcessingError(null);
    setRawResponse(null);
    setAnalysisResults(null);
    
    try {
      // Create the FormData for the file
      console.log('Creating FormData with file', file.name);
      const formData = new FormData();
      formData.append('pdfFile', file);

      // First, try to process the PDF with the debug endpoint
      console.log('Sending processing request to API');
      let processResponse;
      
      try {
        processResponse = await fetch('/api/debug-assessment-improved/test-pdf-processing', {
          method: 'POST',
          body: formData,
          credentials: 'include',
        });
        
        console.log('Processing response status:', processResponse.status);
        const processResponseText = await processResponse.text();
        console.log('Raw processing response:', processResponseText);
        setRawResponse(processResponseText);
        
        if (!processResponse.ok) {
          throw new Error(`Processing failed: ${processResponseText}`);
        }
        
        // Try to parse the JSON
        let processData;
        try {
          processData = JSON.parse(processResponseText);
          console.log('Processing data:', processData);
        } catch (jsonError) {
          console.error('JSON parse error:', jsonError);
          throw new Error(`Failed to parse processing response as JSON: ${processResponseText.substring(0, 100)}...`);
        }
        
        toast({
          title: "PDF Processing Complete",
          description: `Successfully processed ${file.name} with ${processData.chunkCount} chunks.`,
        });
        
        // Now analyze the file with the analysis endpoint
        console.log('Sending analysis request to API');
        const analyzeResponse = await fetch('/api/debug-assessment-improved/test-pdf-analysis', {
          method: 'POST',
          body: formData,
          credentials: 'include',
        });
        
        console.log('Analysis response status:', analyzeResponse.status);
        const analyzeResponseText = await analyzeResponse.text();
        console.log('Raw analysis response:', analyzeResponseText);
        setRawResponse(analyzeResponseText);
        
        if (!analyzeResponse.ok) {
          throw new Error(`Analysis failed: ${analyzeResponseText}`);
        }
        
        // Try to parse the JSON
        let analyzeData;
        try {
          analyzeData = JSON.parse(analyzeResponseText);
          console.log('Analysis data:', analyzeData);
        } catch (jsonError) {
          console.error('JSON parse error:', jsonError);
          throw new Error(`Failed to parse analysis response as JSON: ${analyzeResponseText.substring(0, 100)}...`);
        }
        
        // Set the analysis results
        setAnalysisResults(analyzeData.data || analyzeData);
        
        toast({
          title: "PDF Analysis Complete",
          description: `Successfully analyzed ${file.name}.`,
        });
      } catch (apiError) {
        console.error('API call failed:', apiError);
        throw apiError;
      }
    } catch (err) {
      console.error('Error in handleAnalyzeFile:', err);
      setProcessingError(err instanceof Error ? err.message : 'An unknown error occurred');
      
      toast({
        title: "Analysis Failed",
        description: err instanceof Error ? err.message : 'An unknown error occurred',
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto p-4">
        <Card>
          <CardHeader>
            <CardTitle>PDF Analysis Debug Tool</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div>
                <Label htmlFor="debug-pdf-upload">Upload PDF File</Label>
                <Input 
                  id="debug-pdf-upload" 
                  type="file" 
                  accept=".pdf" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="mb-2"
                />
                {file && (
                  <div className="text-xs text-gray-500 mb-2">
                    Selected file: {file.name} ({Math.round(file.size / 1024)} KB)
                  </div>
                )}
              </div>
              
              <div className="grid grid-cols-1 gap-2">
                <Button 
                  onClick={handleAnalyzeFile} 
                  disabled={!file || isAnalyzing}
                  variant="default"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Analyzing PDF...
                    </>
                  ) : (
                    <>
                      <Award className="h-4 w-4 mr-2" />
                      Analyze PDF
                    </>
                  )}
                </Button>
              </div>
              
              {processingError && (
                <div className="text-sm p-3 bg-red-50 border border-red-200 rounded text-red-700">
                  <AlertTriangle className="h-4 w-4 inline mr-1" /> {processingError}
                </div>
              )}
              
              {analysisResults && (
                <div className="border border-blue-200 rounded-lg p-3 bg-blue-50">
                  <h6 className="font-medium text-blue-800 flex items-center">
                    <CheckCircle className="h-4 w-4 mr-2" /> PDF Analysis Results
                  </h6>
                  <div className="mt-4 space-y-4">
                    <div>
                      <h3 className="text-sm font-medium mb-2">Summary</h3>
                      <p className="text-sm text-gray-800 bg-white p-3 rounded border">
                        {analysisResults.summary || "No summary available"}
                      </p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium mb-2">Strengths</h3>
                      <ul className="list-disc pl-5 space-y-1">
                        {Array.isArray(analysisResults.strengths) ? 
                          analysisResults.strengths.map((strength: any, idx: number) => (
                            <li key={idx} className="text-sm text-gray-800">
                              {typeof strength === 'string' ? strength : (strength.competency || strength.name)}
                            </li>
                          )) : 
                          <li className="text-sm text-gray-500">No strengths identified</li>
                        }
                      </ul>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium mb-2">Development Areas</h3>
                      <ul className="list-disc pl-5 space-y-1">
                        {Array.isArray(analysisResults.developmentAreas) ? 
                          analysisResults.developmentAreas.map((area: any, idx: number) => (
                            <li key={idx} className="text-sm text-gray-800">
                              {typeof area === 'string' ? area : (area.competency || area.name)}
                            </li>
                          )) : 
                          <li className="text-sm text-gray-500">No development areas identified</li>
                        }
                      </ul>
                    </div>
                  </div>
                </div>
              )}
              
              {rawResponse && !analysisResults && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium mb-2">Raw Response</h3>
                  <pre className="text-xs bg-gray-100 p-3 rounded border overflow-auto max-h-64">
                    {rawResponse}
                  </pre>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}