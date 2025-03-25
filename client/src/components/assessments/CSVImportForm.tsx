import React, { useState, useRef, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { parseCSVText, prepare360AssessmentData } from '@/tools/assessment-data-processor';
import { Loader2, Check } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

interface CSVImportFormProps {
  onDataPrepared: (data: any) => void;
  isLoading?: boolean;
}

interface LearningPath {
  id: number;
  title: string;
  description: string;
}

export default function CSVImportForm({ onDataPrepared, isLoading = false }: CSVImportFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [competencyCount, setCompetencyCount] = useState<number>(0);
  const [questionCount, setQuestionCount] = useState<number>(0);
  const [selectedLearningPaths, setSelectedLearningPaths] = useState<number[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Fetch learning paths
  const { data: learningPaths = [], isLoading: loadingLearningPaths } = useQuery<LearningPath[]>({
    queryKey: ['/api/learning-paths'],
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setCompetencyCount(0);
      setQuestionCount(0);
    }
  };

  const toggleLearningPath = (pathId: number) => {
    setSelectedLearningPaths(prevSelected => {
      if (prevSelected.includes(pathId)) {
        return prevSelected.filter(id => id !== pathId);
      } else {
        return [...prevSelected, pathId];
      }
    });
  };

  const handleImport = async () => {
    if (!file) {
      toast({
        title: "No file selected",
        description: "Please select a CSV file to import.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    
    try {
      const text = await file.text();
      const parsedData = parseCSVText(text);
      
      if (parsedData.length === 0) {
        throw new Error("No valid data found in the CSV file.");
      }
      
      // Count unique competencies
      const competencies = new Set(parsedData.map(row => row.Competency));
      setCompetencyCount(competencies.size);
      setQuestionCount(parsedData.length);
      
      // Prepare assessment data with selected learning paths
      const assessmentData = prepare360AssessmentData(text, selectedLearningPaths);
      
      toast({
        title: "CSV import successful",
        description: `Processed ${parsedData.length} questions across ${competencies.size} competencies.`,
      });
      
      // Pass the prepared data to the parent component
      onDataPrepared(assessmentData);
    } catch (error: any) {
      console.error('Error processing CSV:', error);
      toast({
        title: "Import failed",
        description: error.message || "Failed to process the CSV file.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setCompetencyCount(0);
    setQuestionCount(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Import 360 Assessment Questions</CardTitle>
        <CardDescription>
          Upload a CSV file containing competencies and assessment questions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* CSV File Upload Section */}
          <div className="flex flex-col space-y-2">
            <Label htmlFor="csv-file">CSV File</Label>
            <Input
              ref={fileInputRef}
              id="csv-file"
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              disabled={isProcessing || isLoading}
            />
            <p className="text-sm text-muted-foreground">
              The CSV should have at least two columns: "Competency" and "Question"
            </p>
          </div>
          
          {file && (
            <div className="flex flex-wrap gap-2 mt-2">
              <Badge variant="outline">{file.name}</Badge>
              {questionCount > 0 && (
                <>
                  <Badge variant="secondary">{questionCount} questions</Badge>
                  <Badge variant="secondary">{competencyCount} competencies</Badge>
                </>
              )}
            </div>
          )}

          {/* Learning Paths Section */}
          <div className="border-t pt-4">
            <Label className="block mb-2">Associate with Learning Paths (Optional)</Label>
            {loadingLearningPaths ? (
              <div className="flex items-center text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading learning paths...
              </div>
            ) : learningPaths.length > 0 ? (
              <div className="space-y-2 max-h-40 overflow-y-auto border rounded-md p-2">
                {learningPaths.map((path) => (
                  <div key={path.id} className="flex items-start space-x-2">
                    <Checkbox 
                      id={`path-${path.id}`}
                      checked={selectedLearningPaths.includes(path.id)}
                      onCheckedChange={() => toggleLearningPath(path.id)}
                    />
                    <div>
                      <label 
                        htmlFor={`path-${path.id}`} 
                        className="text-sm font-medium cursor-pointer"
                      >
                        {path.title}
                      </label>
                      <p className="text-xs text-muted-foreground">
                        {path.description.length > 60 
                          ? `${path.description.substring(0, 60)}...` 
                          : path.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No learning paths available</p>
            )}
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button 
          variant="outline" 
          onClick={clearFile}
          disabled={!file || isProcessing || isLoading}
        >
          Clear
        </Button>
        <Button 
          onClick={handleImport}
          disabled={!file || isProcessing || isLoading}
        >
          {(isProcessing || isLoading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isProcessing ? 'Processing...' : 'Import Questions'}
        </Button>
      </CardFooter>
    </Card>
  );
}