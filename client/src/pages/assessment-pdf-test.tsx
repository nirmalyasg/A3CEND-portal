import React, { useState, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DashboardLayout } from '@/components/dashboard-layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronDown } from 'lucide-react';

/**
 * A test page for the PDF assessment processing
 * This helps debug the PDF processing pipeline for handling long documents
 */
export default function AssessmentPdfTest() {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingResults, setProcessingResults] = useState<any>(null);
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setProcessingResults(null);
      setAnalysisResults(null);
      setError(null);
    }
  };

  const handleProcessFile = async () => {
    if (!file) {
      setError('Please select a PDF file first');
      return;
    }

    setIsProcessing(true);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('pdfFile', file);

      // Use the improved debug assessment route
      const response = await fetch('/api/debug-assessment-improved/test-pdf-processing', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to process PDF file');
      }

      setProcessingResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAnalyzeFile = async () => {
    if (!file) {
      setError('Please select a PDF file first');
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('pdfFile', file);

      // Use the improved debug assessment route for full analysis
      const response = await fetch('/api/debug-assessment-improved/test-pdf-analysis', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze PDF file');
      }

      setAnalysisResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setProcessingResults(null);
    setAnalysisResults(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-10">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>PDF Assessment Processing Test</CardTitle>
            <CardDescription>
              Test the PDF processing pipeline for better assessment insights
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="border rounded-md p-4">
                <h3 className="text-lg font-medium mb-2">Upload PDF Assessment</h3>
                <div className="grid gap-4">
                  <div className="flex items-center gap-4">
                    <Input 
                      ref={fileInputRef}
                      type="file" 
                      accept=".pdf" 
                      onChange={handleFileChange}
                      className="flex-1"
                    />
                    {file && (
                      <Badge variant="outline" className="px-2 py-1">
                        {file.name} ({Math.round(file.size / 1024)} KB)
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={handleProcessFile} 
                      disabled={!file || isProcessing}
                      className="w-1/2"
                    >
                      {isProcessing ? 'Processing...' : 'Process PDF'}
                    </Button>
                    <Button 
                      onClick={handleAnalyzeFile} 
                      disabled={!file || isAnalyzing}
                      variant="secondary"
                      className="w-1/2"
                    >
                      {isAnalyzing ? 'Analyzing...' : 'Analyze with AI'}
                    </Button>
                  </div>
                  {(isProcessing || isAnalyzing) && (
                    <Progress value={50} className="w-full" />
                  )}
                  
                  {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded">
                      {error}
                    </div>
                  )}
                </div>
              </div>

              {processingResults && (
                <div className="border rounded-md p-4 mt-4">
                  <h3 className="text-lg font-medium mb-2">Processing Results</h3>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="border p-2 rounded">
                      <span className="text-sm text-muted-foreground">Original Text Length</span>
                      <p className="font-medium">{processingResults.originalTextLength.toLocaleString()} chars</p>
                    </div>
                    <div className="border p-2 rounded">
                      <span className="text-sm text-muted-foreground">Preprocessed Text Length</span>
                      <p className="font-medium">{processingResults.preprocessedTextLength.toLocaleString()} chars</p>
                    </div>
                    <div className="border p-2 rounded">
                      <span className="text-sm text-muted-foreground">Number of Chunks</span>
                      <p className="font-medium">{processingResults.chunkCount} chunks</p>
                    </div>
                    <div className="border p-2 rounded">
                      <span className="text-sm text-muted-foreground">Average Chunk Size</span>
                      <p className="font-medium">
                        {Math.round(processingResults.chunks.reduce((acc: number, chunk: any) => acc + chunk.textLength, 0) / processingResults.chunkCount).toLocaleString()} chars
                      </p>
                    </div>
                  </div>
                  
                  <h4 className="font-semibold mb-2">Chunking Overview</h4>
                  <ScrollArea className="h-48 border rounded-md">
                    <div className="p-2 space-y-2">
                      {processingResults.chunks.map((chunk: any, index: number) => (
                        <Collapsible key={index} className="border rounded-md">
                          <CollapsibleTrigger className="flex justify-between items-center p-2 w-full text-left">
                            <div className="flex flex-1 justify-between">
                              <span className="font-medium">{chunk.sectionTitle}</span>
                              <div className="flex items-center gap-2">
                                <Badge variant={chunk.importance > 0.7 ? "default" : "outline"}>
                                  {chunk.importance > 0.7 ? "High" : chunk.importance > 0.3 ? "Medium" : "Low"} Importance
                                </Badge>
                                <span className="text-sm text-muted-foreground">{chunk.textLength} chars</span>
                                <ChevronDown className="h-4 w-4" />
                              </div>
                            </div>
                          </CollapsibleTrigger>
                          <CollapsibleContent className="p-2 border-t">
                            <p className="text-sm">{chunk.textPreview}</p>
                          </CollapsibleContent>
                        </Collapsible>
                      ))}
                    </div>
                  </ScrollArea>

                  <h4 className="font-semibold mt-4 mb-2">Text Sample</h4>
                  <div className="border rounded-md p-2">
                    <p className="text-sm whitespace-pre-wrap">{processingResults.textSample}</p>
                  </div>
                </div>
              )}

              {analysisResults && (
                <div className="border rounded-md p-4 mt-4">
                  <h3 className="text-lg font-medium mb-2">AI Analysis Results</h3>
                  
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="border p-2 rounded">
                      <span className="text-sm text-muted-foreground">Processing Time</span>
                      <p className="font-medium">{analysisResults.meta?.processingTime || "N/A"}</p>
                    </div>
                    <div className="border p-2 rounded">
                      <span className="text-sm text-muted-foreground">Text Length</span>
                      <p className="font-medium">{analysisResults.meta?.textLength?.toLocaleString() || "N/A"} chars</p>
                    </div>
                  </div>
                  
                  <Tabs defaultValue="summary">
                    <TabsList className="grid grid-cols-3 mb-4">
                      <TabsTrigger value="summary">Summary</TabsTrigger>
                      <TabsTrigger value="strengths">Strengths</TabsTrigger>
                      <TabsTrigger value="development">Development Areas</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="summary" className="space-y-4">
                      <h4 className="font-semibold mb-2">Overview</h4>
                      <div className="border rounded-md p-3">
                        <p className="whitespace-pre-wrap">
                          {analysisResults.data?.summary || "No summary available."}
                        </p>
                      </div>
                      
                      {analysisResults.data?.personality && (
                        <>
                          <h4 className="font-semibold mb-2">Personality Profile</h4>
                          <div className="border rounded-md p-3">
                            <p className="whitespace-pre-wrap">
                              {analysisResults.data?.personality || "No personality data available."}
                            </p>
                          </div>
                        </>
                      )}
                      
                      {analysisResults.data?.recommendations && (
                        <>
                          <h4 className="font-semibold mb-2">Recommendations</h4>
                          <div className="border rounded-md p-3">
                            <p className="whitespace-pre-wrap">
                              {analysisResults.data?.recommendations || "No recommendations available."}
                            </p>
                          </div>
                        </>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="strengths">
                      <h4 className="font-semibold mb-2">Key Strengths</h4>
                      <div className="border rounded-md p-3 space-y-2">
                        {Array.isArray(analysisResults.data?.strengths) ? (
                          analysisResults.data.strengths.map((strength: any, i: number) => (
                            <div key={i} className="border-b last:border-b-0 pb-2 last:pb-0">
                              <h5 className="font-medium">{strength.competency || strength.name || `Strength ${i+1}`}</h5>
                              <p className="text-sm">{strength.description || strength.details}</p>
                              {strength.evidence && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  <span className="font-medium">Evidence: </span>
                                  {strength.evidence}
                                </p>
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="whitespace-pre-wrap">
                            {analysisResults.data?.strengths || "No strengths data available."}
                          </p>
                        )}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="development">
                      <h4 className="font-semibold mb-2">Development Areas</h4>
                      <div className="border rounded-md p-3 space-y-2">
                        {Array.isArray(analysisResults.data?.developmentAreas) ? (
                          analysisResults.data.developmentAreas.map((area: any, i: number) => (
                            <div key={i} className="border-b last:border-b-0 pb-2 last:pb-0">
                              <h5 className="font-medium">{area.competency || area.name || `Development Area ${i+1}`}</h5>
                              <p className="text-sm">{area.description || area.details}</p>
                              {area.advice && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  <span className="font-medium">Advice: </span>
                                  {area.advice}
                                </p>
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="whitespace-pre-wrap">
                            {analysisResults.data?.developmentAreas || "No development areas data available."}
                          </p>
                        )}
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={resetForm}>
              Reset
            </Button>
            {(processingResults || analysisResults) && (
              <Button 
                variant="destructive" 
                onClick={() => {
                  setProcessingResults(null);
                  setAnalysisResults(null);
                }}
              >
                Clear Results
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </DashboardLayout>
  );
}