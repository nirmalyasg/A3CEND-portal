import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Info } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';

export default function AssessmentPdfTestPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingResult, setProcessingResult] = useState<any>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [progress, setProgress] = useState(0);
  
  // Only allow admin users to access this page
  if (!user?.isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-[500px]">
          <CardHeader>
            <CardTitle>Admin Access Required</CardTitle>
            <CardDescription>
              You need to be an admin to access this page.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };
  
  const processFile = async () => {
    if (!file) {
      toast({
        title: "No file selected",
        description: "Please select a PDF file first.",
        variant: "destructive"
      });
      return;
    }
    
    try {
      setIsProcessing(true);
      setProgress(10);
      
      // Create form data
      const formData = new FormData();
      formData.append('pdfFile', file);
      
      setProgress(30);
      
      // Send request
      const response = await fetch('/api/debug-assessment/test-pdf-processing', {
        method: 'POST',
        body: formData,
      });
      
      setProgress(90);
      
      // Parse response
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to process PDF');
      }
      
      setProcessingResult(result);
      toast({
        title: "Processing successful",
        description: `PDF processed into ${result.chunkCount} chunks.`
      });
      
    } catch (error) {
      toast({
        title: "Processing failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
      console.error('Error processing PDF:', error);
    } finally {
      setIsProcessing(false);
      setProgress(100);
    }
  };
  
  const analyzeFile = async () => {
    if (!file) {
      toast({
        title: "No file selected",
        description: "Please select a PDF file first.",
        variant: "destructive"
      });
      return;
    }
    
    try {
      setIsAnalyzing(true);
      setProgress(10);
      
      // Create form data
      const formData = new FormData();
      formData.append('pdfFile', file);
      
      setProgress(20);
      
      // Send request
      toast({
        title: "Analysis started",
        description: "This may take a minute or two depending on the file size."
      });
      
      const response = await fetch('/api/debug-assessment/test-pdf-analysis', {
        method: 'POST',
        body: formData,
      });
      
      setProgress(90);
      
      // Parse response
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to analyze PDF');
      }
      
      setAnalysisResult(result);
      toast({
        title: "Analysis successful",
        description: `Analysis completed in ${result.meta?.processingTime || 'unknown time'}.`
      });
      
    } catch (error) {
      toast({
        title: "Analysis failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
      console.error('Error analyzing PDF:', error);
    } finally {
      setIsAnalyzing(false);
      setProgress(100);
    }
  };
  
  return (
    <div className="container p-4 mx-auto">
      <h1 className="mb-6 text-2xl font-bold">Assessment PDF Processing Test</h1>
      
      <Alert className="mb-6">
        <Info className="w-4 h-4" />
        <AlertTitle>Admin testing tool</AlertTitle>
        <AlertDescription>
          This page is for testing PDF processing and analysis functionality.
          Upload a PDF assessment report to test the chunking and analysis pipeline.
        </AlertDescription>
      </Alert>
      
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Upload Assessment PDF</CardTitle>
          <CardDescription>
            Select a PDF file to test processing and analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              className="max-w-sm"
            />
            {file && (
              <p className="text-sm text-muted-foreground">
                Selected file: {file.name} ({(file.size / 1024).toFixed(2)} KB)
              </p>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button 
            onClick={processFile} 
            disabled={!file || isProcessing}
          >
            {isProcessing ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Processing...
              </>
            ) : 'Process PDF (Chunking)'}
          </Button>
          
          <Button 
            onClick={analyzeFile} 
            disabled={!file || isAnalyzing}
            variant="secondary"
          >
            {isAnalyzing ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Analyzing...
              </>
            ) : 'Full PDF Analysis'}
          </Button>
        </CardFooter>
      </Card>
      
      {(isProcessing || isAnalyzing) && (
        <div className="mb-6">
          <p className="mb-2 text-sm font-medium">
            {isProcessing ? 'Processing PDF...' : 'Analyzing PDF...'}
          </p>
          <Progress value={progress} />
        </div>
      )}
      
      {(processingResult || analysisResult) && (
        <Tabs defaultValue={processingResult ? "processing" : "analysis"}>
          <TabsList className="mb-4">
            <TabsTrigger value="processing" disabled={!processingResult}>
              Chunking Results
            </TabsTrigger>
            <TabsTrigger value="analysis" disabled={!analysisResult}>
              Analysis Results
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="processing">
            {processingResult && (
              <Card>
                <CardHeader>
                  <CardTitle>PDF Processing Results</CardTitle>
                  <CardDescription>
                    Original text: {processingResult.originalTextLength} chars | 
                    Preprocessed: {processingResult.preprocessedTextLength} chars |
                    Chunks: {processingResult.chunkCount}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="p-4 mb-4 overflow-auto border rounded max-h-60">
                    <h3 className="mb-2 font-medium">Text Sample:</h3>
                    <p className="whitespace-pre-wrap">{processingResult.textSample}</p>
                  </div>
                  
                  <h3 className="mb-2 font-medium">Chunks:</h3>
                  <div className="space-y-2">
                    {processingResult.chunks.map((chunk: any, index: number) => (
                      <Card key={index}>
                        <CardHeader className="p-3">
                          <CardTitle className="text-sm">
                            {index + 1}. {chunk.sectionTitle} 
                            <span className="ml-2 text-xs text-muted-foreground">
                              (Importance: {chunk.importance})
                            </span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-3 pt-0">
                          <p className="text-xs text-muted-foreground">
                            Position: {chunk.position} | Length: {chunk.textLength} chars
                          </p>
                          <div className="p-2 mt-2 text-sm bg-muted rounded-md overflow-auto max-h-20">
                            {chunk.textPreview}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          
          <TabsContent value="analysis">
            {analysisResult && (
              <Card>
                <CardHeader>
                  <CardTitle>PDF Analysis Results</CardTitle>
                  <CardDescription>
                    Text length: {analysisResult.meta?.textLength} chars | 
                    Processing time: {analysisResult.meta?.processingTime}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="p-4 mb-4 border rounded">
                    <h3 className="mb-2 text-lg font-medium">Summary</h3>
                    <p>{analysisResult.data?.summary}</p>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">Strengths</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="pl-5 list-disc">
                          {analysisResult.data?.strengths?.map((strength: string, index: number) => (
                            <li key={index} className="mb-1">{strength}</li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">Development Areas</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="pl-5 list-disc">
                          {analysisResult.data?.developmentAreas?.map((area: string, index: number) => (
                            <li key={index} className="mb-1">{area}</li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  </div>
                  
                  <Card className="mt-4">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">Recommendations</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="pl-5 list-disc">
                        {analysisResult.data?.recommendations?.map((rec: string, index: number) => (
                          <li key={index} className="mb-1">{rec}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                  
                  {analysisResult.data?.extractionMethod && (
                    <div className="mt-4 text-sm text-muted-foreground">
                      <p>Extraction method: {analysisResult.data.extractionMethod}</p>
                      {analysisResult.data.textLength && (
                        <p>Processed text length: {analysisResult.data.textLength} characters</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}