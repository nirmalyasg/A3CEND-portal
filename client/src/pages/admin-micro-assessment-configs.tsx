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
import { Switch } from "@/components/ui/switch";
import { MultiSelect } from "@/components/ui/multi-select";
import {
  Loader2,
  Plus,
  Edit,
  Trash2,
  Settings,
  Brain,
  Target,
  Zap,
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

// Form validation schema
const configSchema = z.object({
  assessmentId: z.number().min(1, "Assessment is required"),
  title: z.string().min(1, "Title is required"),
  selectedFrameworks: z.array(z.number()).min(1, "At least one framework is required"),
  promptVariables: z.string().optional(),
  analysisPromptTemplate: z.string().min(1, "Analysis prompt template is required"),
  expectedOutputSchema: z.string().optional(),
  autoAnalyze: z.boolean().default(true),
});

type ConfigFormData = z.infer<typeof configSchema>;

// Default prompt template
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
   For each selected framework, provide:
   - Scores/ratings where applicable
   - Behavioral indicators
   - Specific insights

3. **Strengths**
   - Top 3-5 key strengths identified
   - Supporting evidence from responses

4. **Growth Areas**
   - Areas for improvement
   - Specific recommendations

5. **Actionable Recommendations**
   - Concrete next steps
   - Development suggestions
   - Resources or actions to consider

Please format your response in clear, structured JSON that matches the expected output schema.`;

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
      selectedFrameworks: config?.selectedFrameworks || [],
      promptVariables: config?.promptVariables ? JSON.stringify(config.promptVariables, null, 2) : "",
      analysisPromptTemplate: config?.analysisPromptTemplate || DEFAULT_PROMPT_TEMPLATE,
      expectedOutputSchema: config?.expectedOutputSchema ? JSON.stringify(config.expectedOutputSchema, null, 2) : "",
      autoAnalyze: config?.autoAnalyze ?? true,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/micro-assessment/configs", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/configs"] });
      toast({
        title: "Success",
        description: "Micro assessment configuration created successfully",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create configuration",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => apiRequest(`/api/micro-assessment/configs/${config?.id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/configs"] });
      toast({
        title: "Success",
        description: "Micro assessment configuration updated successfully",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update configuration",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ConfigFormData) => {
    const formattedData = {
      ...data,
      promptVariables: data.promptVariables ? JSON.parse(data.promptVariables) : null,
      expectedOutputSchema: data.expectedOutputSchema ? JSON.parse(data.expectedOutputSchema) : null,
    };

    if (config) {
      updateMutation.mutate(formattedData);
    } else {
      createMutation.mutate(formattedData);
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  // Available micro assessments
  const microAssessments = assessments.filter(a => a.type === "micro-assessment");

  // Framework options for MultiSelect
  const frameworkOptions = frameworks.map(f => ({
    value: f.id.toString(),
    label: `${f.name} (${f.category})`,
  }));

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="assessmentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Assessment</FormLabel>
              <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value.toString()}>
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
                <Input {...field} placeholder="e.g., Leadership Assessment AI Analysis" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="selectedFrameworks"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Selected Frameworks</FormLabel>
              <FormControl>
                <MultiSelect
                  options={frameworkOptions}
                  value={field.value.map(id => id.toString())}
                  onValueChange={(values) => field.onChange(values.map(v => parseInt(v)))}
                  placeholder="Select psychological frameworks..."
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="analysisPromptTemplate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Analysis Prompt Template</FormLabel>
              <FormControl>
                <Textarea 
                  {...field} 
                  placeholder="Enter the AI analysis prompt template..."
                  rows={8}
                  className="font-mono text-sm"
                />
              </FormControl>
              <div className="text-sm text-gray-500">
                Use variables like {`{{assessmentTitle}}`}, {`{{frameworks}}`}, {`{{responses}}`} in your template
              </div>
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
                  placeholder={'{"customVariable": "value", "threshold": 0.8}'}
                  rows={3}
                />
              </FormControl>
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
                  placeholder={'{"summary": "string", "strengths": ["string"], "growthAreas": ["string"], "recommendations": ["string"]}'}
                  rows={4}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="autoAnalyze"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">Auto Analyze</FormLabel>
                <div className="text-sm text-muted-foreground">
                  Automatically run AI analysis when assessment is completed
                </div>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {config ? "Update Configuration" : "Create Configuration"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default function AdminMicroAssessmentConfigs() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<MicroAssessmentConfig | undefined>();

  // Fetch micro assessment configs
  const { data: configsResponse, isLoading } = useQuery<{
    success: boolean;
    data: MicroAssessmentConfig[];
  }>({
    queryKey: ["/api/micro-assessment/configs"],
    enabled: !!user?.isAdmin,
  });

  // Fetch assessments
  const { data: assessmentsResponse } = useQuery<{
    success: boolean;
    data: Assessment[];
  }>({
    queryKey: ["/api/assessments"],
    enabled: !!user?.isAdmin,
  });

  // Fetch psychological frameworks
  const { data: frameworksResponse } = useQuery<{
    success: boolean;
    data: PsychologicalFramework[];
  }>({
    queryKey: ["/api/micro-assessment/frameworks"],
    enabled: !!user?.isAdmin,
  });

  const configs = configsResponse?.data || [];
  const assessments = assessmentsResponse?.data || [];
  const frameworks = frameworksResponse?.data || [];

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/micro-assessment/configs/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/configs"] });
      toast({
        title: "Success",
        description: "Configuration deactivated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to deactivate configuration",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (config: MicroAssessmentConfig) => {
    setEditingConfig(config);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingConfig(undefined);
    setIsDialogOpen(true);
  };

  const handleFormSuccess = () => {
    setIsDialogOpen(false);
    setEditingConfig(undefined);
  };

  const handleFormClose = () => {
    setIsDialogOpen(false);
    setEditingConfig(undefined);
  };

  // Helper to get assessment title
  const getAssessmentTitle = (assessmentId: number) => {
    const assessment = assessments.find(a => a.id === assessmentId);
    return assessment?.title || "Unknown Assessment";
  };

  // Helper to get framework names
  const getFrameworkNames = (frameworkIds: number[]) => {
    return frameworkIds
      .map(id => {
        const framework = frameworks.find(f => f.id === id);
        return framework?.name;
      })
      .filter(Boolean)
      .join(", ");
  };

  if (!user?.isAdmin) {
    return (
      <ModernDashboardLayout>
        <div className="p-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Access Denied</h1>
            <p className="mt-2 text-gray-600">
              You need admin privileges to access this page.
            </p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="p-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                <Settings className="h-8 w-8 text-teal-600" />
                Micro Assessment Configurations
              </h1>
              <p className="mt-2 text-gray-600">
                Configure AI analysis for micro assessments
              </p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={handleCreate} className="bg-teal-600 hover:bg-teal-700">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Configuration
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingConfig ? "Edit Configuration" : "Create New Configuration"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingConfig 
                      ? "Update the micro assessment configuration details below."
                      : "Add a new AI analysis configuration for micro assessments."
                    }
                  </DialogDescription>
                </DialogHeader>
                <ConfigForm
                  config={editingConfig}
                  assessments={assessments}
                  frameworks={frameworks}
                  onSuccess={handleFormSuccess}
                  onClose={handleFormClose}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Settings className="h-8 w-8 text-teal-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Configs</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {configs.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Target className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {configs.filter(c => c.status === "active").length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Zap className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Auto Analyze</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {configs.filter(c => c.autoAnalyze).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Brain className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Micro Assessments</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {assessments.filter(a => a.type === "micro-assessment").length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Configurations Table */}
        <Card>
          <CardHeader>
            <CardTitle>Assessment Configurations</CardTitle>
            <CardDescription>
              Manage AI analysis configurations for micro assessments
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner />
              </div>
            ) : configs.length === 0 ? (
              <div className="text-center py-8">
                <Settings className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No configurations found
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Get started by creating a new micro assessment configuration.
                </p>
                <div className="mt-6">
                  <Button onClick={handleCreate}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Configuration
                  </Button>
                </div>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Assessment</TableHead>
                    <TableHead>Configuration Title</TableHead>
                    <TableHead>Frameworks</TableHead>
                    <TableHead>Auto Analyze</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {configs.map((config) => (
                    <TableRow key={config.id}>
                      <TableCell>
                        <div className="font-medium">
                          {getAssessmentTitle(config.assessmentId)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{config.title}</div>
                          <div className="text-sm text-gray-500">
                            Created {new Date(config.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {config.selectedFrameworks.length > 0 ? (
                            <div>
                              <Badge variant="outline">
                                {config.selectedFrameworks.length} frameworks
                              </Badge>
                              <div className="text-xs text-gray-500 mt-1">
                                {getFrameworkNames(config.selectedFrameworks)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-500">None</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={config.autoAnalyze ? "default" : "secondary"}
                        >
                          {config.autoAnalyze ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={config.status === "active" ? "default" : "secondary"}
                        >
                          {config.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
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
                            onClick={() => deleteMutation.mutate(config.id)}
                            disabled={deleteMutation.isPending}
                          >
                            {deleteMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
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
    </ModernDashboardLayout>
  );
}