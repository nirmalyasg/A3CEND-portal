import React, { useState } from 'react';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

/**
 * Debug page for testing PDF analysis functionality
 * Provides more detailed error reporting and logging
 */
export default function PdfAnalysisDebug() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState<any>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<string>('processing');
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [verboseLogging, setVerboseLogging] = useState<boolean>(true);

  // Helper function to add debug logs
  const addDebugLog = (message: string) => {
    if (verboseLogging) {
      setDebugLogs(prev => [...prev, `[${new Date().toISOString()}] ${message}`]);
    }
  };

  // Handle file input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      addDebugLog(`File selected: ${selectedFile.name} (${selectedFile.size} bytes)`);
      setFile(selectedFile);
      setError(null);
      // Reset previous analysis
      setProcessing(null);
      setAnalysis(null);
    }
  };

  // Process PDF file (text extraction only)
  const handleProcessPdf = async () => {
    if (!file) {
      setError('Please select a PDF file first');
      return;
    }

    addDebugLog(`Starting PDF processing for ${file.name}`);
    setLoading(true);
    setProcessing(null);
    setError(null);
    setActiveTab('processing');

    try {
      // Create form data for file upload
      const formData = new FormData();
      formData.append('pdfFile', file);

      // Process PDF text extraction
      addDebugLog('Sending PDF to server for text extraction');
      const response = await apiRequest('/api/debug-assessment-improved/test-pdf-processing', {
        method: 'POST',
        body: formData,
        // Do not set Content-Type header - browser will set it with boundary
      });

      addDebugLog(`Received processing response: ${response.success ? 'success' : 'failure'}`);
      setProcessing(response);
      setActiveTab('processing');
    } catch (err) {
      console.error('Error processing PDF:', err);
      addDebugLog(`Processing error: ${err instanceof Error ? err.message : String(err)}`);
      setError(`Failed to process PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  // Analyze PDF file (AI analysis)
  const handleAnalyzePdf = async () => {
    if (!file) {
      setError('Please select a PDF file first');
      return;
    }

    addDebugLog(`Starting full PDF analysis for ${file.name}`);
    setLoading(true);
    setAnalysis(null);
    setError(null);
    setActiveTab('analysis');

    try {
      // Create form data for file upload
      const formData = new FormData();
      formData.append('pdfFile', file);

      // Send for full analysis
      addDebugLog('Sending PDF to server for AI analysis');
      const response = await apiRequest('/api/debug-assessment-improved/test-pdf-analysis', {
        method: 'POST',
        body: formData,
        // Do not set Content-Type header - browser will set it with boundary
      });

      addDebugLog(`Received analysis response: ${response.success ? 'success' : 'failure'}`);
      
      if (response.error) {
        addDebugLog(`Analysis error: ${response.error}`);
        setError(response.error);
      } else {
        setAnalysis(response);
      }
      setActiveTab('analysis');
    } catch (err) {
      console.error('Error analyzing PDF:', err);
      addDebugLog(`Analysis error: ${err instanceof Error ? err.message : String(err)}`);
      setError(`Failed to analyze PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  // Clear all data and start fresh
  const handleClear = () => {
    setFile(null);
    setProcessing(null);
    setAnalysis(null);
    setError(null);
    setActiveTab('processing');
    setDebugLogs([]);
    addDebugLog('All data cleared');
  };

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">PDF Analysis Debug Tool</h1>
      <p className="text-gray-500 mb-8">
        This tool helps diagnose issues with PDF processing and analysis.
      </p>

      {/* File Upload Section */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Upload Assessment PDF</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid grid-cols-1 gap-2">
              <Label htmlFor="pdf-file">Select PDF File</Label>
              <Input
                id="pdf-file"
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                disabled={loading}
              />
              {file && (
                <p className="text-sm text-muted-foreground">
                  Selected: {file.name} ({Math.round(file.size / 1024)} KB)
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button 
                onClick={handleProcessPdf} 
                disabled={!file || loading}
                variant="outline"
              >
                {loading && activeTab === 'processing' ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</>
                ) : (
                  'Process PDF (Text Only)'
                )}
              </Button>
              
              <Button 
                onClick={handleAnalyzePdf} 
                disabled={!file || loading}
                variant="default"
              >
                {loading && activeTab === 'analysis' ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</>
                ) : (
                  'Analyze PDF (AI Analysis)'
                )}
              </Button>
              
              <Button 
                onClick={handleClear} 
                variant="destructive" 
                disabled={loading}
                className="mt-2 sm:mt-0"
              >
                Clear All
              </Button>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox 
                id="verbose-logging" 
                checked={verboseLogging}
                onCheckedChange={(checked) => setVerboseLogging(checked as boolean)}
              />
              <Label htmlFor="verbose-logging">Enable verbose logging</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Results Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList className="grid grid-cols-3">
          <TabsTrigger value="processing">PDF Processing</TabsTrigger>
          <TabsTrigger value="analysis">AI Analysis</TabsTrigger>
          <TabsTrigger value="logs">Debug Logs</TabsTrigger>
        </TabsList>

        {/* Processing Results */}
        <TabsContent value="processing">
          <Card>
            <CardHeader>
              <CardTitle>PDF Processing Results</CardTitle>
            </CardHeader>
            <CardContent>
              {loading && activeTab === 'processing' ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                  <p>Processing PDF content...</p>
                </div>
              ) : processing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h3 className="text-sm font-medium">Status</h3>
                      <p className="text-sm">{processing.success ? 'Success' : 'Failed'}</p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium">Processing Time</h3>
                      <p className="text-sm">{processing.processingTime || 'N/A'}</p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium">Original Text Length</h3>
                      <p className="text-sm">{processing.originalTextLength || 0} characters</p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium">Preprocessed Text Length</h3>
                      <p className="text-sm">{processing.preprocessedTextLength || 0} characters</p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium">Chunks</h3>
                      <p className="text-sm">{processing.chunkCount || 0}</p>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h3 className="text-sm font-medium mb-2">Text Sample</h3>
                    <div className="bg-muted p-4 rounded-md max-h-56 overflow-auto">
                      <pre className="text-xs whitespace-pre-wrap">{processing.textSample || 'No text available'}</pre>
                    </div>
                  </div>

                  {processing.chunks && processing.chunks.length > 0 && (
                    <>
                      <Separator />
                      
                      <div>
                        <h3 className="text-sm font-medium mb-2">Chunks Information</h3>
                        <div className="space-y-2">
                          {processing.chunks.map((chunk: any, index: number) => (
                            <div key={index} className="border rounded-md p-2">
                              <p className="text-xs font-medium">{chunk.sectionTitle || `Chunk ${index + 1}`} ({chunk.textLength} chars)</p>
                              <p className="text-xs text-muted-foreground mt-1">{chunk.textPreview}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No processing results yet. Upload a PDF and click "Process PDF".</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analysis Results */}
        <TabsContent value="analysis">
          <Card>
            <CardHeader>
              <CardTitle>AI Analysis Results</CardTitle>
            </CardHeader>
            <CardContent>
              {loading && activeTab === 'analysis' ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                  <p>Analyzing PDF content with AI...</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    This may take a minute or two depending on the size of the document.
                  </p>
                </div>
              ) : analysis ? (
                <div className="space-y-4">
                  {/* Meta Information */}
                  {analysis.meta && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h3 className="text-sm font-medium">Status</h3>
                        <p className="text-sm">{analysis.success ? 'Success' : 'Failed'}</p>
                      </div>
                      <div>
                        <h3 className="text-sm font-medium">Processing Time</h3>
                        <p className="text-sm">{analysis.meta.processingTime || 'N/A'}</p>
                      </div>
                      <div>
                        <h3 className="text-sm font-medium">Text Length</h3>
                        <p className="text-sm">{analysis.meta.textLength || 0} characters</p>
                      </div>
                      <div>
                        <h3 className="text-sm font-medium">Chunks Analyzed</h3>
                        <p className="text-sm">{analysis.meta.chunkCount || 0}</p>
                      </div>
                    </div>
                  )}

                  <Separator />

                  {/* Analysis Data */}
                  {analysis.data && (
                    <div className="space-y-4">
                      {/* Summary */}
                      {analysis.data.summary && (
                        <div>
                          <h3 className="text-sm font-medium mb-2">Summary</h3>
                          <div className="bg-muted p-4 rounded-md">
                            <p className="text-sm">{analysis.data.summary}</p>
                          </div>
                        </div>
                      )}

                      {/* Personality */}
                      {analysis.data.personality && (
                        <div>
                          <h3 className="text-sm font-medium mb-2">Personality Profile</h3>
                          <div className="bg-muted p-4 rounded-md">
                            <p className="text-sm">{analysis.data.personality}</p>
                          </div>
                        </div>
                      )}

                      {/* Strengths */}
                      {analysis.data.strengths && analysis.data.strengths.length > 0 && (
                        <div>
                          <h3 className="text-sm font-medium mb-2">Key Strengths</h3>
                          <div className="space-y-2">
                            {analysis.data.strengths.map((strength: any, index: number) => (
                              <div key={index} className="bg-muted p-3 rounded-md">
                                <p className="text-sm font-medium">
                                  {typeof strength === 'string' 
                                    ? strength 
                                    : strength.competency || strength.name}
                                </p>
                                {typeof strength !== 'string' && strength.description && (
                                  <p className="text-sm mt-1">{strength.description}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Development Areas */}
                      {analysis.data.developmentAreas && analysis.data.developmentAreas.length > 0 && (
                        <div>
                          <h3 className="text-sm font-medium mb-2">Development Areas</h3>
                          <div className="space-y-2">
                            {analysis.data.developmentAreas.map((area: any, index: number) => (
                              <div key={index} className="bg-muted p-3 rounded-md">
                                <p className="text-sm font-medium">
                                  {typeof area === 'string' 
                                    ? area 
                                    : area.competency || area.name}
                                </p>
                                {typeof area !== 'string' && area.description && (
                                  <p className="text-sm mt-1">{area.description}</p>
                                )}
                                {typeof area !== 'string' && area.advice && (
                                  <p className="text-sm italic mt-1">Advice: {area.advice}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Recommendations */}
                      {analysis.data.recommendations && analysis.data.recommendations.length > 0 && (
                        <div>
                          <h3 className="text-sm font-medium mb-2">Recommendations</h3>
                          <div className="space-y-2">
                            {analysis.data.recommendations.map((rec: string, index: number) => (
                              <div key={index} className="bg-muted p-3 rounded-md">
                                <p className="text-sm">{rec}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Raw Data (if JSON parsing failed) */}
                      {analysis.data.raw && (
                        <div>
                          <h3 className="text-sm font-medium mb-2">Raw Analysis</h3>
                          <div className="bg-muted p-4 rounded-md max-h-96 overflow-auto">
                            <pre className="text-xs whitespace-pre-wrap">{analysis.data.raw}</pre>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Error Display */}
                  {!analysis.success && analysis.error && (
                    <div className="bg-red-50 text-red-800 p-4 rounded-md">
                      <h3 className="text-sm font-medium mb-2">Analysis Error</h3>
                      <p className="text-sm">{analysis.error}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No analysis results yet. Upload a PDF and click "Analyze PDF".</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Debug Logs */}
        <TabsContent value="logs">
          <Card>
            <CardHeader>
              <CardTitle>Debug Logs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-black text-green-400 p-4 rounded-md max-h-96 overflow-auto font-mono">
                {debugLogs.length > 0 ? (
                  debugLogs.map((log, index) => (
                    <div key={index} className="text-xs whitespace-pre-wrap mb-1">{log}</div>
                  ))
                ) : (
                  <p className="text-xs">No logs available yet.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}