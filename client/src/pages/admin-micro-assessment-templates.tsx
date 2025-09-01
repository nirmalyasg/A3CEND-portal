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
  FileText,
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

// Types
interface QuestionnaireTemplate {
  id: number;
  name: string;
  description: string;
  category: string;
  questionStructure: any;
  defaultFrameworks: number[];
  sampleQuestions: any;
  isSystemTemplate: boolean;
  createdByUserId: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
}

// Simplified form validation schema
const templateSchema = z.object({
  title: z.string().min(1, "Template title is required"),
  questions: z.string().min(1, "Questions JSON is required"),
});

type TemplateFormData = z.infer<typeof templateSchema>;

const SAMPLE_QUESTIONS_JSON = `{
  "questions": [
    {
      "type": "likert",
      "text": "I am outgoing and sociable",
      "scale": "1-5"
    },
    {
      "type": "text",
      "text": "Describe your leadership style"
    },
    {
      "type": "scale",
      "text": "How confident are you in public speaking?",
      "scale": "1-10"
    }
  ]
}`;

function TemplateForm({ 
  template, 
  onSuccess, 
  onClose 
}: { 
  template?: QuestionnaireTemplate;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const { toast } = useToast();
  
  const form = useForm<TemplateFormData>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      title: template?.name || "",
      questions: template?.questionStructure ? JSON.stringify(template.questionStructure, null, 2) : "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/micro-assessment/templates", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/templates"] });
      toast({
        title: "Success",
        description: "Template created successfully",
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
    mutationFn: (data: any) => apiRequest(`/api/micro-assessment/templates/${template?.id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/templates"] });
      toast({
        title: "Success",
        description: "Template updated successfully",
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

  const onSubmit = (values: TemplateFormData) => {
    try {
      const questionsObj = JSON.parse(values.questions);
      
      const submitData = {
        name: values.title,
        description: `${values.title} questionnaire template`,
        category: "General",
        questionStructure: questionsObj,
        defaultFrameworks: [],
        sampleQuestions: questionsObj,
        isSystemTemplate: false,
        isActive: true,
      };

      if (template) {
        updateMutation.mutate(submitData);
      } else {
        createMutation.mutate(submitData);
      }
    } catch (error) {
      toast({
        title: "Invalid JSON",
        description: "Please provide valid JSON format for questions",
        variant: "destructive",
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Template Title</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g., Personality Assessment, Leadership Evaluation" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="questions"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Questions (JSON Format)</FormLabel>
              <FormControl>
                <Textarea 
                  {...field} 
                  placeholder={SAMPLE_QUESTIONS_JSON}
                  rows={12}
                  className="font-mono text-sm"
                />
              </FormControl>
              <div className="text-sm text-gray-500">
                Define questions in JSON format. Supported types: "likert", "text", "scale"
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
                {template ? "Updating..." : "Creating..."}
              </>
            ) : (
              template ? "Update Template" : "Create Template"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default function AdminMicroAssessmentTemplates() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedTemplate, setSelectedTemplate] = useState<QuestionnaireTemplate | undefined>();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Fetch templates
  const { data: templatesResponse, isLoading, error } = useQuery<{
    success: boolean;
    data: QuestionnaireTemplate[];
  }>({
    queryKey: ["/api/micro-assessment/templates"],
    enabled: !!user,
  });

  const templates = templatesResponse?.data || [];

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => 
      apiRequest(`/api/micro-assessment/templates/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/templates"] });
      toast({
        title: "Success",
        description: "Template deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete template",
        variant: "destructive",
      });
    },
  });

  const handleFormSuccess = () => {
    setIsDialogOpen(false);
    setSelectedTemplate(undefined);
  };

  const handleFormClose = () => {
    setIsDialogOpen(false);
    setSelectedTemplate(undefined);
  };

  const handleEdit = (template: QuestionnaireTemplate) => {
    setSelectedTemplate(template);
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this template?")) {
      deleteMutation.mutate(id);
    }
  };

  const getQuestionCount = (questionStructure: any) => {
    try {
      if (questionStructure?.questions) {
        return questionStructure.questions.length;
      }
      return 0;
    } catch {
      return 0;
    }
  };

  if (isLoading) {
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
                <FileText className="h-8 w-8 text-teal-600" />
                Question Templates
              </h1>
              <p className="text-gray-600 mt-2">
                Create and manage reusable questionnaire templates
              </p>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  className="bg-teal-600 hover:bg-teal-700"
                  onClick={() => {
                    setSelectedTemplate(undefined);
                    setIsDialogOpen(true);
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Template
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {selectedTemplate ? "Edit Template" : "Add Template"}
                  </DialogTitle>
                  <DialogDescription>
                    {selectedTemplate 
                      ? "Update the questionnaire template" 
                      : "Create a new questionnaire template with questions in JSON format"
                    }
                  </DialogDescription>
                </DialogHeader>
                <TemplateForm 
                  template={selectedTemplate}
                  onSuccess={handleFormSuccess}
                  onClose={handleFormClose}
                />
              </DialogContent>
            </Dialog>
          </div>

          {/* Templates Table */}
          <Card>
            <CardHeader>
              <CardTitle>All Templates</CardTitle>
              <CardDescription>
                Manage questionnaire templates for micro assessments
              </CardDescription>
            </CardHeader>
            <CardContent>
              {templates.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No templates</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Get started by creating your first questionnaire template.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Template Name</TableHead>
                      <TableHead>Questions</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {templates.map((template) => (
                      <TableRow key={template.id}>
                        <TableCell className="font-medium">{template.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {getQuestionCount(template.questionStructure)} questions
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="default">
                            Active
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(template)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(template.id)}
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