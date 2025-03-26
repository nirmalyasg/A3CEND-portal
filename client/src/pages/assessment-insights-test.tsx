import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { CheckCircle, AlertTriangle, Info } from "lucide-react";

// Helper function to create API requests
const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(endpoint, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  
  return await response.json();
};

export default function AssessmentInsightsTest() {
  const [documentText, setDocumentText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<any | null>(null);
  const [openaiStatus, setOpenaiStatus] = useState<"unknown" | "checking" | "available" | "unavailable">("unknown");

  // Test OpenAI configuration
  const checkOpenAI = async () => {
    setOpenaiStatus("checking");
    try {
      const response = await apiRequest("/api/debug-assessment/test-openai");
      setOpenaiStatus(response.success ? "available" : "unavailable");
    } catch (err) {
      console.error("Error checking OpenAI:", err);
      setOpenaiStatus("unavailable");
    }
  };
  
  // Test document analysis
  const analyzeDocument = async () => {
    if (!documentText.trim()) {
      setError("Please enter document text to analyze");
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setResults(null);
    
    try {
      const response = await apiRequest("/api/debug-assessment/test-analysis", {
        method: "POST",
        body: JSON.stringify({ text: documentText })
      });
      
      if (response.success) {
        setResults(response.data);
      } else {
        setError(response.error || "Analysis failed");
      }
    } catch (err) {
      console.error("Error analyzing document:", err);
      setError("An error occurred while communicating with the server");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container max-w-4xl mx-auto py-8">
      <h1 className="text-3xl font-bold mb-2">Assessment Insights Debug Tool</h1>
      <p className="text-gray-500 mb-6">Admin tool for testing assessment document analysis</p>
      
      <div className="mb-6">
        <Button 
          onClick={checkOpenAI} 
          variant="outline" 
          className="mb-2"
          disabled={openaiStatus === "checking"}
        >
          {openaiStatus === "checking" ? (
            <>
              <LoadingSpinner size="sm" className="mr-2" />
              Checking OpenAI...
            </>
          ) : "Check OpenAI Configuration"}
        </Button>
        
        {openaiStatus === "available" && (
          <Alert className="bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertTitle>OpenAI Connection Available</AlertTitle>
            <AlertDescription>
              The system can successfully communicate with OpenAI.
            </AlertDescription>
          </Alert>
        )}
        
        {openaiStatus === "unavailable" && (
          <Alert className="bg-red-50 border-red-200">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertTitle>OpenAI Connection Unavailable</AlertTitle>
            <AlertDescription>
              The system cannot communicate with OpenAI. Check API key configuration.
            </AlertDescription>
          </Alert>
        )}
      </div>
      
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Test Document Analysis</CardTitle>
          <CardDescription>Paste assessment text to analyze it directly</CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Paste the assessment document content here..."
            className="min-h-[200px]"
            value={documentText}
            onChange={(e) => setDocumentText(e.target.value)}
          />
        </CardContent>
        <CardFooter className="flex justify-between">
          <div>
            <span className="text-xs text-gray-500">
              {documentText.length} characters ({Math.round(documentText.length / 4)} tokens approx)
            </span>
          </div>
          <Button 
            onClick={analyzeDocument} 
            disabled={isLoading || !documentText.trim()}
          >
            {isLoading ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Analyzing...
              </>
            ) : "Analyze Document"}
          </Button>
        </CardFooter>
      </Card>
      
      {error && (
        <Alert className="mb-6 bg-red-50 border-red-200">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertTitle>Analysis Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {results && (
        <Card>
          <CardHeader>
            <CardTitle>Analysis Results</CardTitle>
            <CardDescription>
              Insights extracted from the document
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium mb-2">Summary</h3>
                <p className="text-gray-700">{results.summary}</p>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-medium mb-2">Strengths</h3>
                <div className="space-y-2">
                  {results.strengths.map((strength: string, index: number) => (
                    <div key={index} className="flex items-start">
                      <Badge variant="outline" className="bg-green-50 text-green-700 mr-2">Strength</Badge>
                      <p>{strength}</p>
                    </div>
                  ))}
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-medium mb-2">Development Areas</h3>
                <div className="space-y-2">
                  {results.developmentAreas.map((area: string, index: number) => (
                    <div key={index} className="flex items-start">
                      <Badge variant="outline" className="bg-amber-50 text-amber-700 mr-2">Development</Badge>
                      <p>{area}</p>
                    </div>
                  ))}
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-medium mb-2">Recommendations</h3>
                <div className="space-y-2">
                  {results.recommendations.map((rec: string, index: number) => (
                    <div key={index} className="flex items-start">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 mr-2">Action</Badge>
                      <p>{rec}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}