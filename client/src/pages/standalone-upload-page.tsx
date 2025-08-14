import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const StandaloneUploadPage: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<any>(null);
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      toast({
        title: 'Error',
        description: 'Please select a file to upload',
        variant: 'destructive',
      });
      return;
    }
    
    setIsUploading(true);
    setUploadResult(null);
    
    try {
      // Enhanced logging for debugging
      console.log('Creating FormData object');
      const formData = new FormData();
      console.log('Appending file to FormData:', {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type
      });
      
      // Use key 'file' to match server-side multer configuration
      formData.append('file', file);
      
      console.log('Making fetch request to /api/standalone-upload');
      const response = await fetch('/api/standalone-upload', {
        method: 'POST',
        body: formData,
        // Let the browser set the content type with proper boundary
      });
      
      console.log('Response received, status:', response.status);
      const contentType = response.headers.get('content-type');
      console.log('Response content type:', contentType);
      
      let data;
      try {
        data = await response.json();
        console.log('Parsed response data:', data);
      } catch (parseError) {
        console.error('Error parsing response:', parseError);
        const text = await response.text();
        console.log('Raw response text:', text);
        throw new Error('Failed to parse server response: ' + (text?.substring(0, 100) || 'Empty response'));
      }
      
      setUploadResult(data);
      
      if (response.ok) {
        toast({
          title: 'Success',
          description: 'File uploaded successfully',
        });
      } else {
        toast({
          title: 'Error',
          description: data.message || 'Failed to upload file',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to upload file',
        variant: 'destructive',
      });
      setUploadResult({ success: false, error: String(error) });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="container mx-auto my-8 px-4">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Standalone Upload Test</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="file" className="block text-sm font-medium">
                Select File
              </label>
              <input
                id="file"
                type="file"
                onChange={handleFileChange}
                className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                disabled={isUploading}
              />
            </div>
            
            <Button type="submit" disabled={isUploading || !file}>
              {isUploading ? 'Uploading...' : 'Upload File'}
            </Button>
          </form>
          
          {uploadResult && (
            <div className="mt-6 p-4 border rounded-lg bg-muted">
              <h3 className="font-semibold mb-2">
                {uploadResult.success ? 'Success!' : 'Error'}
              </h3>
              <pre className="text-xs overflow-auto p-2 bg-background rounded">
                {JSON.stringify(uploadResult, null, 2)}
              </pre>
              {uploadResult.success && uploadResult.file?.s3Url && (
                <div className="mt-4">
                  <h4 className="font-medium mb-2">Uploaded File:</h4>
                  <a 
                    href={uploadResult.file.s3Url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    View uploaded file
                  </a>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StandaloneUploadPage;