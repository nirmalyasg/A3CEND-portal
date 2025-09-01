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
  Brain,
  BookOpen,
  Target,
  Users,
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

// Types
interface PsychologicalFramework {
  id: number;
  name: string;
  description: string;
  category: string;
  keyDimensions: string[];
  scoringGuidelines: any;
  referenceSource: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
}

// Form validation schema
const frameworkSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  keyDimensions: z.string().optional(),
  referenceSource: z.string().optional(),
});

type FrameworkFormData = z.infer<typeof frameworkSchema>;

// Framework categories
const FRAMEWORK_CATEGORIES = [
  "Personality",
  "Leadership",
  "Behavioral",
  "Cognitive", 
  "Emotional Intelligence",
  "Communication",
  "Cultural",
  "Other"
];

function FrameworkForm({ 
  framework, 
  onSuccess, 
  onClose 
}: { 
  framework?: PsychologicalFramework; 
  onSuccess: () => void;
  onClose: () => void;
}) {
  const { toast } = useToast();
  
  const form = useForm<FrameworkFormData>({
    resolver: zodResolver(frameworkSchema),
    defaultValues: {
      name: framework?.name || "",
      description: framework?.description || "",
      category: framework?.category || "",
      keyDimensions: framework?.keyDimensions?.join(", ") || "",
      referenceSource: framework?.referenceSource || "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/micro-assessment/frameworks", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/frameworks"] });
      toast({
        title: "Success",
        description: "Psychological framework created successfully",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create framework",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => apiRequest(`/api/micro-assessment/frameworks/${framework?.id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/frameworks"] });
      toast({
        title: "Success",
        description: "Psychological framework updated successfully",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update framework",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FrameworkFormData) => {
    const formattedData = {
      ...data,
      keyDimensions: data.keyDimensions 
        ? data.keyDimensions.split(",").map(dim => dim.trim()).filter(Boolean)
        : [],
    };

    if (framework) {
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
              <FormLabel>Framework Name</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g., Big Five Personality Model" />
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
                  placeholder="Detailed description of the psychological framework..."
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
                  {FRAMEWORK_CATEGORIES.map((category) => (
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
          name="keyDimensions"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Key Dimensions (comma-separated)</FormLabel>
              <FormControl>
                <Input 
                  {...field} 
                  placeholder="e.g., Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism" 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="referenceSource"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reference Source (optional)</FormLabel>
              <FormControl>
                <Input 
                  {...field} 
                  placeholder="e.g., Costa & McCrae (1992)" 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {framework ? "Update Framework" : "Create Framework"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default function AdminMicroAssessmentFrameworks() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingFramework, setEditingFramework] = useState<PsychologicalFramework | undefined>();

  // Fetch psychological frameworks
  const { data: frameworksResponse, isLoading } = useQuery<{
    success: boolean;
    data: PsychologicalFramework[];
  }>({
    queryKey: ["/api/micro-assessment/frameworks"],
    enabled: !!user?.isAdmin,
  });

  const frameworks = frameworksResponse?.data || [];

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/micro-assessment/frameworks/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/frameworks"] });
      toast({
        title: "Success",
        description: "Framework deactivated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to deactivate framework",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (framework: PsychologicalFramework) => {
    setEditingFramework(framework);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingFramework(undefined);
    setIsDialogOpen(true);
  };

  const handleFormSuccess = () => {
    setIsDialogOpen(false);
    setEditingFramework(undefined);
  };

  const handleFormClose = () => {
    setIsDialogOpen(false);
    setEditingFramework(undefined);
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
                <Brain className="h-8 w-8 text-teal-600" />
                Psychological Frameworks
              </h1>
              <p className="mt-2 text-gray-600">
                Manage psychological assessment frameworks for micro assessments
              </p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={handleCreate} className="bg-teal-600 hover:bg-teal-700">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Framework
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>
                    {editingFramework ? "Edit Framework" : "Create New Framework"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingFramework 
                      ? "Update the psychological framework details below."
                      : "Add a new psychological framework for micro assessments."
                    }
                  </DialogDescription>
                </DialogHeader>
                <FrameworkForm
                  framework={editingFramework}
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
                <Brain className="h-8 w-8 text-teal-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Frameworks</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {frameworks.length}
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
                    {frameworks.filter(f => f.isActive).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <BookOpen className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Categories</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {new Set(frameworks.map(f => f.category)).size}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Popular Category</p>
                  <p className="text-lg font-bold text-gray-900">
                    {frameworks.length > 0 
                      ? Object.entries(
                          frameworks.reduce((acc, f) => {
                            acc[f.category] = (acc[f.category] || 0) + 1;
                            return acc;
                          }, {} as Record<string, number>)
                        ).sort(([,a], [,b]) => b - a)[0]?.[0] || "None"
                      : "None"
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Frameworks Table */}
        <Card>
          <CardHeader>
            <CardTitle>Psychological Frameworks</CardTitle>
            <CardDescription>
              Manage and configure psychological frameworks for micro assessments
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner />
              </div>
            ) : frameworks.length === 0 ? (
              <div className="text-center py-8">
                <Brain className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No frameworks found
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Get started by creating a new psychological framework.
                </p>
                <div className="mt-6">
                  <Button onClick={handleCreate}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Framework
                  </Button>
                </div>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Key Dimensions</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {frameworks.map((framework) => (
                    <TableRow key={framework.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{framework.name}</div>
                          <div className="text-sm text-gray-500 mt-1">
                            {framework.description.length > 80
                              ? `${framework.description.substring(0, 80)}...`
                              : framework.description}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{framework.category}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {framework.keyDimensions.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {framework.keyDimensions.slice(0, 2).map((dim) => (
                                <Badge key={dim} variant="secondary" className="text-xs">
                                  {dim}
                                </Badge>
                              ))}
                              {framework.keyDimensions.length > 2 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{framework.keyDimensions.length - 2} more
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-500">None specified</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {framework.referenceSource || "Not specified"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={framework.isActive ? "default" : "secondary"}
                        >
                          {framework.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(framework)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteMutation.mutate(framework.id)}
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