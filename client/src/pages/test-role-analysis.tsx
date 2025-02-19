import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { apiRequest } from "@/lib/queryClient";

export default function TestRoleAnalysisPage() {
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setResponse(null);

    try {
      const formData = new FormData(e.currentTarget);
      const jobDescription = formData.get('jobDescription');

      if (!jobDescription) {
        throw new Error('Job description is required');
      }

      const result = await apiRequest('/api/roles/test-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ jobDescription }),
      });

      console.log('API Response:', result);
      setResponse(result);

      toast({
        title: "Success",
        description: "Job description analyzed successfully",
      });
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : 'Failed to analyze job description',
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Test Role Analysis</h1>
          <p className="text-muted-foreground mt-2">
            Test the OpenAI integration for analyzing job descriptions
          </p>
        </div>

        <div className="grid gap-8">
          <Card className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="jobDescription">Job Description</Label>
                <Textarea
                  id="jobDescription"
                  name="jobDescription"
                  placeholder="Paste a job description here..."
                  className="h-48"
                />
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  'Analyze Description'
                )}
              </Button>
            </form>
          </Card>

          {response && (
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4">Analysis Result</h2>
              <pre className="bg-secondary p-4 rounded-lg overflow-auto max-h-[500px]">
                {JSON.stringify(response, null, 2)}
              </pre>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
