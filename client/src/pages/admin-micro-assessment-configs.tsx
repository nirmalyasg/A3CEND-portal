import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Plus,
  Edit,
  Trash2,
  Settings,
  Brain,
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

// Types
interface MicroAssessmentConfig {
  id: number;
  assessmentId: number;
  title: string;
  selectedFrameworks: number[];
  promptVariables: any;
  analysisPromptTemplate: string;
  expectedOutputSchema: any;
  autoAnalyze: boolean;
  status: string;
  createdAt: string;
  updatedAt: string | null;
}

interface Assessment {
  id: number;
  title: string;
  description: string;
  type: string;
}

interface PsychologicalFramework {
  id: number;
  name: string;
  description: string;
  category: string;
  isActive: boolean;
}

// Simplified form validation schema
const configSchema = z.object({
  assessmentId: z.number().min(1, "Assessment is required"),
  title: z.string().min(1, "Configuration title is required"),
  promptVariables: z.string().optional(),
  expectedOutputSchema: z.string().optional(),
});

type ConfigFormData = z.infer<typeof configSchema>;

// Default prompt template (preset)
const DEFAULT_PROMPT_TEMPLATE = `Analyze the following micro assessment responses using the selected psychological frameworks.

Assessment Title: {{assessmentTitle}}
Selected Frameworks: {{frameworks}}

Response Data:
{{responses}}

Please provide a comprehensive analysis that includes:

1. **Overall Assessment Summary**
   - General insights about the respondent
   - Key patterns and themes identified

2. **Framework-Specific Analysis**
   For each selected framework, provide detailed analysis based on the responses

3. **Key Strengths**
   - List specific strengths and positive attributes
   - Evidence from responses supporting these strengths

4. **Development Areas**
   - Identify areas for growth and improvement
   - Specific behaviors or skills to develop

5. **Actionable Recommendations**
   - Concrete steps for development
   - Suggested activities or interventions
   - Timeline and measurable goals

6. **Framework Integration**
   - How different frameworks complement each other
   - Holistic view of the individual

Provide the analysis in a clear, actionable format that can be easily understood by both the individual and their development team.`;

function ConfigForm({ 
  config, 
  assessments,
  frameworks,
  onSuccess, 
  onClose 
}: { 
  config?: MicroAssessmentConfig;
  assessments: Assessment[];
  frameworks: PsychologicalFramework[];
  onSuccess: () => void;
  onClose: () => void;
}) {
  const { toast } = useToast();
  
  const form = useForm<ConfigFormData>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      assessmentId: config?.assessmentId || 0,
      title: config?.title || "",
      promptVariables: config?.promptVariables ? JSON.stringify(config.promptVariables, null, 2) : `{
  "analysis_depth": "comprehensive",
  "confidence_threshold": 0.8,
  "include_recommendations": true
}`,
      expectedOutputSchema: config?.expectedOutputSchema ? JSON.stringify(config.expectedOutputSchema, null, 2) : `{
  "summary": "string",
  "strengths": ["string"],
  "development_areas": ["string"],
  "recommendations": ["string"],
  "confidence_score": "number"
}`,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/micro-assessment/configs", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/configs"] });
      toast({
        title: "Success",
        description: "Configuration created successfully",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => apiRequest(`/api/micro-assessment/configs/${config?.id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/configs"] });
      toast({
        title: "Success",
        description: "Configuration updated successfully",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: ConfigFormData) => {
    try {
      let promptVariables = {};
      let expectedOutputSchema = {};

      if (values.promptVariables?.trim()) {
        promptVariables = JSON.parse(values.promptVariables);
      }
      
      if (values.expectedOutputSchema?.trim()) {
        expectedOutputSchema = JSON.parse(values.expectedOutputSchema);
      }

      const submitData = {
        assessmentId: values.assessmentId,
        title: values.title,
        selectedFrameworks: frameworks.filter(f => f.isActive).map(f => f.id), // Auto-select all active frameworks
        promptVariables,
        analysisPromptTemplate: DEFAULT_PROMPT_TEMPLATE, // Use preset template
        expectedOutputSchema,
        autoAnalyze: true, // Always enable auto-analyze
      };

      if (config) {
        updateMutation.mutate(submitData);
      } else {
        createMutation.mutate(submitData);
      }
    } catch (error) {
      toast({
        title: "Invalid JSON",
        description: "Please provide valid JSON format",
        variant: "destructive",
      });
    }
  };

  const microAssessments = assessments.filter(a => a.type === 'micro-assessment');

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="assessmentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Assessment</FormLabel>
              <Select 
                onValueChange={(value) => field.onChange(parseInt(value))} 
                value={field.value.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an assessment" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {microAssessments.map((assessment) => (
                    <SelectItem key={assessment.id} value={assessment.id.toString()}>
                      {assessment.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Configuration Title</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g., Leadership Assessment Config, Personality Analysis Setup" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="promptVariables"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Prompt Variables (JSON)</FormLabel>
              <FormControl>
                <Textarea 
                  {...field} 
                  placeholder='{"customVariable": "value", "threshold": 0.8}'
                  rows={4}
                  className="font-mono text-sm"
                />
              </FormControl>
              <div className="text-sm text-gray-500">
                Optional JSON object with custom variables for AI analysis
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="expectedOutputSchema"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Expected Output Schema (JSON)</FormLabel>
              <FormControl>
                <Textarea 
                  {...field} 
                  placeholder='{"summary": "string", "strengths": ["array"], "recommendations": ["array"]}'
                  rows={4}
                  className="font-mono text-sm"
                />
              </FormControl>
              <div className="text-sm text-gray-500">
                Optional JSON schema defining expected AI output structure
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end space-x-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={createMutation.isPending || updateMutation.isPending}
            className="bg-teal-600 hover:bg-teal-700"
          >
            {(createMutation.isPending || updateMutation.isPending) ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {config ? "Updating..." : "Creating..."}
              </>
            ) : (
              config ? "Update Configuration" : "Create Configuration"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default function AdminMicroAssessmentConfigs() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedConfig, setSelectedConfig] = useState<MicroAssessmentConfig | undefined>();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Fetch data
  const { data: configsResponse, isLoading: configsLoading } = useQuery<{
    success: boolean;
    data: MicroAssessmentConfig[];
  }>({
    queryKey: ["/api/micro-assessment/configs"],
    enabled: !!user,
  });

  const { data: assessmentsResponse } = useQuery<{
    success: boolean;
    data: Assessment[];
  }>({
    queryKey: ["/api/assessments"],
    enabled: !!user,
  });

  const { data: frameworksResponse } = useQuery<{
    success: boolean;
    data: PsychologicalFramework[];
  }>({
    queryKey: ["/api/micro-assessment/frameworks"],
    enabled: !!user,
  });

  const configs = configsResponse?.data || [];
  const assessments = assessmentsResponse?.data || [];
  const frameworks = frameworksResponse?.data || [];

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => 
      apiRequest(`/api/micro-assessment/configs/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/configs"] });
      toast({
        title: "Success",
        description: "Configuration deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete configuration",
        variant: "destructive",
      });
    },
  });

  const handleFormSuccess = () => {
    setIsDialogOpen(false);
    setSelectedConfig(undefined);
  };

  const handleFormClose = () => {
    setIsDialogOpen(false);
    setSelectedConfig(undefined);
  };

  const handleEdit = (config: MicroAssessmentConfig) => {
    setSelectedConfig(config);
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this configuration?")) {
      deleteMutation.mutate(id);
    }
  };

  const getAssessmentTitle = (assessmentId: number) => {
    const assessment = assessments.find(a => a.id === assessmentId);
    return assessment?.title || "Unknown Assessment";
  };

  if (configsLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <LoadingSpinner size="lg" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="p-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                <Settings className="h-8 w-8 text-teal-600" />
                Assessment Configurations
              </h1>
              <p className="text-gray-600 mt-2">
                Configure AI analysis settings for micro assessments
              </p>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  className="bg-teal-600 hover:bg-teal-700"
                  onClick={() => {
                    setSelectedConfig(undefined);
                    setIsDialogOpen(true);
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Configuration
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {selectedConfig ? "Edit Configuration" : "Add Configuration"}
                  </DialogTitle>
                  <DialogDescription>
                    {selectedConfig 
                      ? "Update the micro assessment configuration" 
                      : "Create a new micro assessment configuration with AI analysis settings"
                    }
                  </DialogDescription>
                </DialogHeader>
                <ConfigForm 
                  config={selectedConfig}
                  assessments={assessments}
                  frameworks={frameworks}
                  onSuccess={handleFormSuccess}
                  onClose={handleFormClose}
                />
              </DialogContent>
            </Dialog>
          </div>

          {/* Configurations Table */}
          <Card>
            <CardHeader>
              <CardTitle>All Configurations</CardTitle>
              <CardDescription>
                Manage AI analysis configurations for micro assessments
              </CardDescription>
            </CardHeader>
            <CardContent>
              {configs.length === 0 ? (
                <div className="text-center py-8">
                  <Settings className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No configurations</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Get started by creating your first assessment configuration.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Configuration</TableHead>
                      <TableHead>Assessment</TableHead>
                      <TableHead>Frameworks</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {configs.map((config) => (
                      <TableRow key={config.id}>
                        <TableCell className="font-medium">{config.title}</TableCell>
                        <TableCell>{getAssessmentTitle(config.assessmentId)}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {config.selectedFrameworks.length} frameworks
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="default">
                            <Brain className="mr-1 h-3 w-3" />
                            AI Enabled
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(config)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(config.id)}
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}