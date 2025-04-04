import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '../lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { FileText, Upload, Loader2, RefreshCcw, AlertCircle, CheckCircle, ArrowUpCircle, PieChart } from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';

interface UserDocument {
  id: number;
  userId: number;
  title: string;
  documentType: string;
  fileKey: string;
  url: string;
  metadata?: {
    fileSize?: number;
    mimeType?: string;
    uploadedAt?: string;
    description?: string;
    assessmentInsights?: {
      summary: string;
      strengths: string[];
      developmentAreas: string[];
      recommendations: string[];
    };
    analyzedAt?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export default function AssessmentAnalysisPage() {
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [activeTab, setActiveTab] = useState<string>('upload');
  const [analyzeProgress, setAnalyzeProgress] = useState<number>(0);
  const [analyzeInProgress, setAnalyzeInProgress] = useState<boolean>(false);
  const [currentDocId, setCurrentDocId] = useState<number | null>(null);

  // Fetch user's assessment documents
  const { data: documentsData, isLoading, refetch } = useQuery({
    queryKey: ['/api/assessment-documents'],
    queryFn: () => apiRequest('/api/assessment-documents'),
  });

  const documents = documentsData?.data || [];

  // Handle file upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      console.log('Sending upload request with FormData:', {
        keys: Array.from(formData.keys())
      });
      
      try {
        // Use XMLHttpRequest for a more reliable form data upload
        return new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', '/api/assessment-documents/upload', true);
          
          // Set up completion handler
          xhr.onload = function() {
            if (xhr.status >= 200 && xhr.status < 300) {
              try {
                const data = JSON.parse(xhr.responseText);
                resolve(data);
              } catch (e) {
                reject(new Error('Invalid JSON response from server'));
              }
            } else {
              try {
                const errorData = JSON.parse(xhr.responseText);
                reject(new Error(errorData.message || `Upload failed with status: ${xhr.status}`));
              } catch (e) {
                reject(new Error(`Upload failed with status: ${xhr.status}`));
              }
            }
          };
          
          // Set up error handler
          xhr.onerror = function() {
            reject(new Error('Network error during upload'));
          };
          
          // Include auth cookies
          xhr.withCredentials = true;
          
          // Send the form data
          xhr.send(formData);
        });
      } catch (error) {
        console.error('Error during upload:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      toast({
        title: 'Document uploaded successfully',
        description: 'Your assessment report has been uploaded.',
      });
      setFile(null);
      setTitle('');
      setDescription('');
      refetch();

      if (data?.data?.document) {
        // Set the current document ID for analysis
        setCurrentDocId(data.data.document.id);
        // Switch to insights tab
        setActiveTab('insights');
        // Automatically start analysis
        startAnalysis(data.data.document.id);
      }
    },
    onError: (error) => {
      toast({
        title: 'Failed to upload document',
        description: error instanceof Error ? error.message : 'An error occurred while uploading your document',
        variant: 'destructive',
      });
    },
  });

  // Handle analyze document mutation
  const analyzeMutation = useMutation({
    mutationFn: async (documentId: number) => {
      return await apiRequest(`/api/assessment-documents/${documentId}/analyze`, {
        method: 'POST',
      });
    },
    onSuccess: () => {
      toast({
        title: 'Analysis complete',
        description: 'The assessment report has been analyzed successfully.',
      });
      setAnalyzeInProgress(false);
      setAnalyzeProgress(100);
      refetch();
    },
    onError: (error) => {
      toast({
        title: 'Analysis failed',
        description: error instanceof Error ? error.message : 'An error occurred during analysis',
        variant: 'destructive',
      });
      setAnalyzeInProgress(false);
      setAnalyzeProgress(0);
    },
  });

  // Start the analysis process
  const startAnalysis = (documentId: number) => {
    setAnalyzeInProgress(true);
    setAnalyzeProgress(10);
    
    // Simulate progress until real progress is available
    const interval = setInterval(() => {
      setAnalyzeProgress((prev) => {
        const newProgress = prev + Math.random() * 10;
        return newProgress >= 90 ? 90 : newProgress;
      });
    }, 1500);
    
    // Start the analysis
    analyzeMutation.mutate(documentId, {
      onSettled: () => {
        clearInterval(interval);
      }
    });
  };

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      
      // Auto-populate title if not already set
      if (!title) {
        setTitle(selectedFile.name.replace(/\.[^/.]+$/, '')); // Remove extension
      }
    }
  };

  // Handle form submission with improved form handling
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      toast({
        title: 'No file selected',
        description: 'Please select a file to upload',
        variant: 'destructive',
      });
      return;
    }
    
    // Check if file type is supported
    const fileType = file.type.toLowerCase();
    const isValidType = 
      fileType.includes('pdf') || 
      fileType.includes('ppt') || 
      fileType.includes('word') || 
      fileType.includes('doc');
    
    if (!isValidType) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload a PDF, PowerPoint, or Word document',
        variant: 'destructive',
      });
      return;
    }
    
    // Create a new FormData object
    const formData = new FormData();
    
    // Always use the file directly
    const fileToUpload = file;
    
    // Just log detected MIME type for debugging
    if (!fileType.includes('pdf') && !fileType.includes('ppt') && !fileType.includes('doc')) {
      // Check extension as a fallback
      const extension = file.name.split('.').pop()?.toLowerCase();
      let detectedType = 'application/octet-stream'; // default
      
      if (extension === 'pdf') {
        detectedType = 'application/pdf';
      } else if (['ppt', 'pptx'].includes(extension || '')) {
        detectedType = 'application/vnd.ms-powerpoint';
      } else if (['doc', 'docx'].includes(extension || '')) {
        detectedType = 'application/msword';
      }
      
      console.log(`Detected MIME type from extension: ${detectedType} for file with type ${file.type}`);
    }
    
    // Append the file with proper name to ensure consistent handling
    formData.append('file', fileToUpload);
    
    // Add other form fields
    if (title) {
      formData.append('title', title);
    }
    
    if (description) {
      formData.append('description', description);
    }
    
    // Log the form data for debugging
    console.log('Submitting file upload:', {
      fileName: fileToUpload.name,
      fileType: fileToUpload.type,
      fileSize: fileToUpload.size,
      title: title || fileToUpload.name,
      formDataEntries: Array.from(formData.entries()).map(([key]) => key)
    });
    
    // Use the fixed mutation method
    uploadMutation.mutate(formData);
  };

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4 md:px-8">
      <h1 className="text-3xl font-bold mb-2">Document Analysis</h1>
      <p className="text-gray-600 mb-6">
        Upload and analyze assessment reports to gain insights about strengths and development areas
      </p>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="upload">Upload & Analyze</TabsTrigger>
          <TabsTrigger value="insights">Document Insights</TabsTrigger>
          <TabsTrigger value="library">Report Library</TabsTrigger>
        </TabsList>
        
        {/* Upload & Analyze Tab */}
        <TabsContent value="upload">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="h-5 w-5 mr-2 text-primary" />
                Smart Assessment Analysis
              </CardTitle>
              <CardDescription>
                Upload your assessment report to generate insights about your strengths and development areas.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-6">
                <p className="text-sm text-blue-700 flex items-baseline">
                  <AlertCircle className="h-4 w-4 mr-2 flex-shrink-0" />
                  <span>For best results, upload a PDF assessment report from a professional assessment provider.</span>
                </p>
              </div>
              
              <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="title">Title</Label>
                    <Input 
                      id="title"
                      placeholder="Assessment Report Title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="description">Description (Optional)</Label>
                    <Input 
                      id="description"
                      placeholder="Brief description of the assessment"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="file">Upload Assessment PDF</Label>
                    <div className="mt-1 flex items-center">
                      <Input 
                        id="file"
                        type="file"
                        accept=".pdf,.doc,.docx,.ppt,.pptx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                        onChange={handleFileChange}
                        className="flex-1"
                      />
                    </div>
                    {file && (
                      <p className="mt-2 text-sm text-gray-500">
                        Selected file: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                      </p>
                    )}
                  </div>
                  
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setFile(null);
                        setTitle('');
                        setDescription('');
                      }}
                      disabled={uploadMutation.isPending}
                    >
                      Reset
                    </Button>
                    <Button
                      type="submit"
                      disabled={!file || uploadMutation.isPending}
                      className="flex items-center"
                    >
                      {uploadMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4 mr-2" />
                          Process PDF
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </form>
              
              {uploadMutation.isSuccess && (
                <div className="mt-4 bg-green-50 p-3 rounded-md border border-green-200">
                  <p className="text-sm text-green-700 flex items-center">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Document uploaded successfully! Analysis will start automatically.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Document Insights Tab */}
        <TabsContent value="insights">
          <Card>
            <CardHeader>
              <CardTitle>Document Insights</CardTitle>
              <CardDescription>
                View insights extracted from your assessment reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : documents.filter((doc: UserDocument) => doc.documentType === 'assessment').length === 0 ? (
                <div className="text-center p-8">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gray-100 mb-4">
                    <FileText className="h-6 w-6 text-gray-500" />
                  </div>
                  <h3 className="text-lg font-medium mb-2">No assessment documents</h3>
                  <p className="text-gray-500 mb-4">
                    Upload an assessment report to see insights here.
                  </p>
                  <Button onClick={() => setActiveTab('upload')} variant="outline">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  {analyzeInProgress && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-500 mb-2 flex items-center">
                        <Loader2 className="h-4 w-4 mr-2 animate-spin text-primary" />
                        Analyzing document...
                      </p>
                      <Progress value={analyzeProgress} className="h-2" />
                    </div>
                  )}
                  
                  {documents
                    .filter((doc: UserDocument) => doc.documentType === 'assessment')
                    .sort((a: UserDocument, b: UserDocument) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                    .map((doc: UserDocument) => (
                      <Card key={doc.id} className="overflow-hidden border">
                        <CardHeader className="pb-3 bg-gray-50">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <CardTitle className="text-lg flex items-center">
                                <FileText className="h-5 w-5 mr-2 text-primary" />
                                {doc.title}
                              </CardTitle>
                              <CardDescription>
                                Uploaded on {new Date(doc.createdAt).toLocaleDateString()}
                              </CardDescription>
                            </div>
                            <div className="flex space-x-2">
                              {!doc.metadata?.assessmentInsights && (
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => startAnalysis(doc.id)}
                                  disabled={analyzeInProgress || currentDocId === doc.id}
                                >
                                  {analyzeMutation.isPending && currentDocId === doc.id ? (
                                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                  ) : (
                                    <RefreshCcw className="h-4 w-4 mr-1" />
                                  )}
                                  Analyze
                                </Button>
                              )}
                              <a 
                                href={doc.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                              >
                                <Button size="sm" variant="outline">
                                  <ArrowUpCircle className="h-4 w-4 mr-1" />
                                  Open
                                </Button>
                              </a>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 mt-2">
                            <Badge variant={doc.metadata?.assessmentInsights ? "default" : "outline"}>
                              {doc.metadata?.assessmentInsights ? "Analyzed" : "Not Analyzed"}
                            </Badge>
                            
                            {doc.metadata?.mimeType && (
                              <Badge variant="outline" className="text-gray-500">
                                {doc.metadata.mimeType.split('/')[1].toUpperCase()}
                              </Badge>
                            )}
                          </div>
                        </CardHeader>
                        
                        {doc.metadata?.assessmentInsights ? (
                          <CardContent className="pt-4">
                            <div className="space-y-4">
                              <div>
                                <h3 className="font-semibold mb-2">Summary</h3>
                                <p className="text-gray-700 text-sm">
                                  {doc.metadata.assessmentInsights.summary}
                                </p>
                              </div>
                              
                              <Separator />
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                  <h4 className="font-medium text-sm text-gray-500 mb-2 flex items-center">
                                    <span className="inline-block w-3 h-3 bg-green-500 rounded-full mr-2"></span>
                                    Strengths
                                  </h4>
                                  <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                                    {doc.metadata.assessmentInsights.strengths.map((strength: string, idx: number) => (
                                      <li key={idx}>{strength}</li>
                                    ))}
                                  </ul>
                                </div>
                                
                                <div>
                                  <h4 className="font-medium text-sm text-gray-500 mb-2 flex items-center">
                                    <span className="inline-block w-3 h-3 bg-yellow-500 rounded-full mr-2"></span>
                                    Development Areas
                                  </h4>
                                  <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                                    {doc.metadata.assessmentInsights.developmentAreas.map((area: string, idx: number) => (
                                      <li key={idx}>{area}</li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                              
                              <div>
                                <h4 className="font-medium text-sm text-gray-500 mb-2">Recommendations</h4>
                                <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                                  {doc.metadata.assessmentInsights.recommendations.map((recommendation: string, idx: number) => (
                                    <li key={idx}>{recommendation}</li>
                                  ))}
                                </ul>
                              </div>
                              
                              {doc.metadata.analyzedAt && (
                                <div className="text-xs text-gray-400 text-right">
                                  Analysis performed on {new Date(doc.metadata.analyzedAt).toLocaleString()}
                                </div>
                              )}
                            </div>
                          </CardContent>
                        ) : (
                          <CardContent className="pt-4">
                            <Alert className="bg-amber-50 border-amber-200">
                              <AlertTriangle className="h-4 w-4 text-amber-500" />
                              <AlertTitle className="text-amber-600 text-sm font-medium">Not Analyzed</AlertTitle>
                              <AlertDescription className="text-amber-700 text-xs">
                                This document hasn't been analyzed yet. Click "Analyze" to extract insights.
                              </AlertDescription>
                            </Alert>
                          </CardContent>
                        )}
                      </Card>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Report Library Tab */}
        <TabsContent value="library">
          <Card>
            <CardHeader>
              <CardTitle>Report Library</CardTitle>
              <CardDescription>
                Access all your uploaded assessment reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : documents.filter((doc: UserDocument) => doc.documentType === 'assessment').length === 0 ? (
                <div className="text-center p-8">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gray-100 mb-4">
                    <FileText className="h-6 w-6 text-gray-500" />
                  </div>
                  <h3 className="text-lg font-medium mb-2">No documents</h3>
                  <p className="text-gray-500 mb-4">
                    You haven't uploaded any assessment reports yet.
                  </p>
                  <Button onClick={() => setActiveTab('upload')} variant="outline">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                </div>
              ) : (
                <div className="relative overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                      <tr>
                        <th scope="col" className="px-6 py-3">Title</th>
                        <th scope="col" className="px-6 py-3">Upload Date</th>
                        <th scope="col" className="px-6 py-3">Status</th>
                        <th scope="col" className="px-6 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {documents
                        .filter((doc: UserDocument) => doc.documentType === 'assessment')
                        .sort((a: UserDocument, b: UserDocument) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                        .map((doc: UserDocument) => (
                          <tr key={doc.id} className="bg-white border-b hover:bg-gray-50">
                            <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">
                              {doc.title}
                            </td>
                            <td className="px-6 py-4">
                              {new Date(doc.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4">
                              <Badge variant={doc.metadata?.assessmentInsights ? "default" : "outline"}>
                                {doc.metadata?.assessmentInsights ? "Analyzed" : "Not Analyzed"}
                              </Badge>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex space-x-2">
                                <a 
                                  href={doc.url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-500 hover:text-blue-700"
                                >
                                  <Button size="sm" variant="outline">
                                    View
                                  </Button>
                                </a>
                                {!doc.metadata?.assessmentInsights && (
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => startAnalysis(doc.id)}
                                    disabled={analyzeInProgress}
                                  >
                                    Analyze
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}