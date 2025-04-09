import { useState, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function MulterTestPage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
      
      // Create a preview URL for the image
      const objectUrl = URL.createObjectURL(selectedFile);
      setPreviewUrl(objectUrl);
      
      // Clean up the previous preview URL if it exists
      return () => {
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }
      };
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
      // Create a FormData object
      const formData = new FormData();
      formData.append('file', file);
      
      console.log(`Uploading file: ${file.name}, size: ${file.size}, type: ${file.type}`);
      
      // Use the multer-specific endpoint
      const response = await fetch('/api/multer-upload-test', {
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

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="container py-10">
      <Card className="max-w-lg mx-auto">
        <CardHeader>
          <CardTitle>Multer File Upload Test</CardTitle>
          <CardDescription>
            This test page uses multer instead of express-fileupload for more reliable uploads
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex justify-center mb-6">
            <div className="relative w-32 h-32 cursor-pointer" onClick={triggerFileInput}>
              <Avatar className="w-32 h-32">
                <AvatarImage src={previewUrl || undefined} alt="Preview" />
                <AvatarFallback className="text-2xl">
                  {file ? file.name.substring(0, 2).toUpperCase() : 'IMG'}
                </AvatarFallback>
              </Avatar>
              <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity rounded-full">
                <span className="text-white text-sm font-medium">
                  {file ? 'Change Image' : 'Select Image'}
                </span>
              </div>
              <Input 
                ref={fileInputRef}
                type="file" 
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          </div>
          
          <div className="space-y-2">
            {file && (
              <p className="text-sm text-muted-foreground text-center">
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
          
          {result && result.success && (
            <div className="bg-green-50 border border-green-200 rounded-md p-4 text-green-600">
              <p className="font-medium">Upload Successful!</p>
              {result.file?.s3Url && (
                <div className="mt-2">
                  <p className="text-sm font-medium">S3 URL:</p>
                  <p className="text-xs break-all mt-1">{result.file.s3Url}</p>
                </div>
              )}
            </div>
          )}
          
          {result && !result.success && (
            <div className="bg-gray-50 border rounded-md p-4 overflow-auto">
              <p className="text-red-600 font-medium">Upload Failed</p>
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