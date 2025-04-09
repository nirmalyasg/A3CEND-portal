import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function TestUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
    }
  };

  const uploadFile = async () => {
    if (!file) {
      setError('Please select a file first!');
      return;
    }
    
    setUploading(true);
    setError(null);
    setResult(null);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      console.log(`Uploading file: ${file.name}, size: ${file.size}, type: ${file.type}`);
      
      const response = await fetch('/api/coaches/test-upload', {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      console.log('Upload response:', data);
      
      setResult(data);
      if (!data.success) {
        setError(data.message || 'Upload failed');
      }
    } catch (err) {
      console.error('Error uploading file:', err);
      setError(err instanceof Error ? err.message : 'Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="container py-10">
      <Card className="max-w-lg mx-auto">
        <CardHeader>
          <CardTitle>Test File Upload</CardTitle>
          <CardDescription>
            This page helps diagnose file upload issues by providing a simple upload interface
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="file-upload" className="font-medium">
              Select a file to upload:
            </label>
            <Input 
              id="file-upload" 
              type="file" 
              onChange={handleFileChange}
              className="cursor-pointer"
            />
            {file && (
              <p className="text-sm text-muted-foreground">
                Selected file: {file.name} ({(file.size / 1024).toFixed(2)} KB)
              </p>
            )}
          </div>
          
          <Button 
            onClick={uploadFile} 
            disabled={uploading || !file}
            className="w-full"
          >
            {uploading ? 'Uploading...' : 'Upload File'}
          </Button>
          
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4 text-red-600">
              {error}
            </div>
          )}
          
          {result && (
            <div className="bg-gray-50 border rounded-md p-4 overflow-auto">
              <p className={result.success ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                {result.success ? 'Upload Successful!' : 'Upload Failed'}
              </p>
              <pre className="text-xs mt-2 whitespace-pre-wrap">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}