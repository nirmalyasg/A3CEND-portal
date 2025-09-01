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
import {
  Loader2,
  Plus,
  Edit,
  Trash2,
  FileText,
  Layers,
  Target,
  Settings,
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

interface PsychologicalFramework {
  id: number;
  name: string;
  description: string;
  category: string;
  isActive: boolean;
}

// Form validation schema
const templateSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  questionStructure: z.string().optional(),
  defaultFrameworks: z.array(z.number()).optional(),
  sampleQuestions: z.string().optional(),
  isSystemTemplate: z.boolean().optional(),
});

type TemplateFormData = z.infer<typeof templateSchema>;

// Template categories
const TEMPLATE_CATEGORIES = [
  "Personality Assessment",
  "Leadership Evaluation", 
  "Behavioral Analysis",
  "Skills Assessment",
  "Cultural Fit",
  "Performance Review",
  "Team Dynamics",
  "Other"
];

function TemplateForm({ 
  template, 
  frameworks,
  onSuccess, 
  onClose 
}: { 
  template?: QuestionnaireTemplate;
  frameworks: PsychologicalFramework[];
  onSuccess: () => void;
  onClose: () => void;
}) {
  const { toast } = useToast();
  
  const form = useForm<TemplateFormData>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      name: template?.name || "",
      description: template?.description || "",
      category: template?.category || "",
      questionStructure: template?.questionStructure ? JSON.stringify(template.questionStructure, null, 2) : "",
      defaultFrameworks: template?.defaultFrameworks || [],
      sampleQuestions: template?.sampleQuestions ? JSON.stringify(template.sampleQuestions, null, 2) : "",
      isSystemTemplate: template?.isSystemTemplate || false,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/micro-assessment/templates", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/templates"] });
      toast({
        title: "Success",
        description: "Questionnaire template created successfully",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create template",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => apiRequest(`/api/micro-assessment/templates/${template?.id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/templates"] });
      toast({
        title: "Success",
        description: "Questionnaire template updated successfully",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update template",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: TemplateFormData) => {
    const formattedData = {
      ...data,
      questionStructure: data.questionStructure ? JSON.parse(data.questionStructure) : null,
      sampleQuestions: data.sampleQuestions ? JSON.parse(data.sampleQuestions) : null,
      defaultFrameworks: data.defaultFrameworks || [],
    };

    if (template) {
      updateMutation.mutate(formattedData);
    } else {
      createMutation.mutate(formattedData);
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Template Name</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g., Leadership Assessment Template" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea 
                  {...field} 
                  placeholder="Detailed description of the questionnaire template..."
                  rows={3}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {TEMPLATE_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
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
          name="questionStructure"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Question Structure (JSON)</FormLabel>
              <FormControl>
                <Textarea 
                  {...field} 
                  placeholder={'{"questions": [{"type": "likert", "text": "I am outgoing and sociable", "scale": "1-5"}]}'}
                  rows={4}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="sampleQuestions"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Sample Questions (JSON)</FormLabel>
              <FormControl>
                <Textarea 
                  {...field} 
                  placeholder={'{"samples": ["I am outgoing and sociable", "I tend to find fault with others"]}'}
                  rows={3}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="isSystemTemplate"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">System Template</FormLabel>
                <div className="text-sm text-muted-foreground">
                  Mark as a system-wide template available to all users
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
            {template ? "Update Template" : "Create Template"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default function AdminMicroAssessmentTemplates() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<QuestionnaireTemplate | undefined>();

  // Fetch questionnaire templates
  const { data: templatesResponse, isLoading } = useQuery<{
    success: boolean;
    data: QuestionnaireTemplate[];
  }>({
    queryKey: ["/api/micro-assessment/templates"],
    enabled: !!user?.isAdmin,
  });

  // Fetch psychological frameworks for default selection
  const { data: frameworksResponse } = useQuery<{
    success: boolean;
    data: PsychologicalFramework[];
  }>({
    queryKey: ["/api/micro-assessment/frameworks"],
    enabled: !!user?.isAdmin,
  });

  const templates = templatesResponse?.data || [];
  const frameworks = frameworksResponse?.data || [];

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/micro-assessment/templates/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/templates"] });
      toast({
        title: "Success",
        description: "Template deactivated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to deactivate template",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (template: QuestionnaireTemplate) => {
    setEditingTemplate(template);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingTemplate(undefined);
    setIsDialogOpen(true);
  };

  const handleFormSuccess = () => {
    setIsDialogOpen(false);
    setEditingTemplate(undefined);
  };

  const handleFormClose = () => {
    setIsDialogOpen(false);
    setEditingTemplate(undefined);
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
                <FileText className="h-8 w-8 text-teal-600" />
                Questionnaire Templates
              </h1>
              <p className="mt-2 text-gray-600">
                Manage questionnaire templates for micro assessments
              </p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={handleCreate} className="bg-teal-600 hover:bg-teal-700">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Template
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingTemplate ? "Edit Template" : "Create New Template"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingTemplate 
                      ? "Update the questionnaire template details below."
                      : "Add a new questionnaire template for micro assessments."
                    }
                  </DialogDescription>
                </DialogHeader>
                <TemplateForm
                  template={editingTemplate}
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
                <FileText className="h-8 w-8 text-teal-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Templates</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {templates.length}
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
                    {templates.filter(t => t.isActive).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Layers className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Categories</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {new Set(templates.map(t => t.category)).size}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Settings className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">System Templates</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {templates.filter(t => t.isSystemTemplate).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Templates Table */}
        <Card>
          <CardHeader>
            <CardTitle>Questionnaire Templates</CardTitle>
            <CardDescription>
              Manage and configure questionnaire templates for micro assessments
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner />
              </div>
            ) : templates.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No templates found
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Get started by creating a new questionnaire template.
                </p>
                <div className="mt-6">
                  <Button onClick={handleCreate}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Template
                  </Button>
                </div>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Default Frameworks</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {templates.map((template) => (
                    <TableRow key={template.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{template.name}</div>
                          <div className="text-sm text-gray-500 mt-1">
                            {template.description.length > 80
                              ? `${template.description.substring(0, 80)}...`
                              : template.description}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{template.category}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={template.isSystemTemplate ? "default" : "secondary"}
                        >
                          {template.isSystemTemplate ? "System" : "Custom"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {template.defaultFrameworks.length > 0 ? (
                            <Badge variant="outline">
                              {template.defaultFrameworks.length} frameworks
                            </Badge>
                          ) : (
                            <span className="text-gray-500">None</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={template.isActive ? "default" : "secondary"}
                        >
                          {template.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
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
                            onClick={() => deleteMutation.mutate(template.id)}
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