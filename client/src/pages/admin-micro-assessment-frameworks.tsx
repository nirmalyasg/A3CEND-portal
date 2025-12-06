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
  Brain,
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

// Simplified form validation schema
const frameworkSchema = z.object({
  name: z.string().min(1, "Framework name is required"),
  keyDimensions: z.string().min(1, "Key dimensions are required"),
});

type FrameworkFormData = z.infer<typeof frameworkSchema>;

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
      keyDimensions: framework?.keyDimensions?.join(", ") || "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/micro-assessment/frameworks", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/frameworks"] });
      toast({
        title: "Success",
        description: "Framework created successfully",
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
    mutationFn: (data: any) => apiRequest(`/api/micro-assessment/frameworks/${framework?.id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/frameworks"] });
      toast({
        title: "Success",
        description: "Framework updated successfully",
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

  const onSubmit = (values: FrameworkFormData) => {
    const keyDimensionsArray = values.keyDimensions 
      ? values.keyDimensions.split(",").map(dim => dim.trim()).filter(dim => dim)
      : [];
    
    const submitData = {
      name: values.name,
      description: `${values.name} psychological framework`,
      category: "General",
      keyDimensions: keyDimensionsArray,
      referenceSource: null,
      isActive: true,
    };

    if (framework) {
      updateMutation.mutate(submitData);
    } else {
      createMutation.mutate(submitData);
    }
  };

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
                <Input {...field} placeholder="e.g., Big Five Personality, Leadership Assessment, Communication Skills" />
              </FormControl>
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
                <Textarea 
                  {...field} 
                  placeholder="e.g., Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism"
                  rows={3}
                />
              </FormControl>
              <div className="text-sm text-gray-500">
                Enter key dimensions separated by commas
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
                {framework ? "Updating..." : "Creating..."}
              </>
            ) : (
              framework ? "Update Framework" : "Create Framework"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default function AdminMicroAssessmentFrameworks() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedFramework, setSelectedFramework] = useState<PsychologicalFramework | undefined>();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  console.log("AdminMicroAssessmentFrameworks render, user:", user, "authLoading:", authLoading);

  // Debug: If auth is still loading, show a simple message
  if (authLoading) {
    return (
      <div className="p-8 bg-yellow-100">
        <h1 className="text-2xl font-bold">Auth Loading...</h1>
        <p>Waiting for authentication to complete</p>
      </div>
    );
  }

  // Debug: If no user, show message
  if (!user) {
    return (
      <div className="p-8 bg-red-100">
        <h1 className="text-2xl font-bold">No User</h1>
        <p>User is not authenticated</p>
      </div>
    );
  }

  // Fetch frameworks
  const { data: frameworksResponse, isLoading, error } = useQuery<{
    success: boolean;
    data: PsychologicalFramework[];
  }>({
    queryKey: ["/api/micro-assessment/frameworks"],
    enabled: !!user,
  });

  console.log("Query state:", { isLoading, error, data: frameworksResponse });

  const frameworks = frameworksResponse?.data || [];

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => 
      apiRequest(`/api/micro-assessment/frameworks/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/frameworks"] });
      toast({
        title: "Success",
        description: "Framework deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete framework",
        variant: "destructive",
      });
    },
  });

  const handleFormSuccess = () => {
    setIsDialogOpen(false);
    setSelectedFramework(undefined);
  };

  const handleFormClose = () => {
    setIsDialogOpen(false);
    setSelectedFramework(undefined);
  };

  const handleEdit = (framework: PsychologicalFramework) => {
    setSelectedFramework(framework);
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this framework?")) {
      deleteMutation.mutate(id);
    }
  };

  // Debug: Show loading state
  if (isLoading) {
    console.log("Showing loading state");
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <div className="text-center">
            <LoadingSpinner size="lg" />
            <p className="mt-4 text-gray-600">Loading frameworks...</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  // Debug: Show error state
  if (error) {
    console.log("Error state:", error);
    return (
      <ModernDashboardLayout>
        <div className="p-8">
          <div className="text-red-600">Error loading frameworks: {String(error)}</div>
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
                <Brain className="h-8 w-8 text-teal-600" />
                Psychological Frameworks
              </h1>
              <p className="text-gray-600 mt-2">
                Create and manage psychological frameworks for SkillPulse
              </p>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  className="bg-teal-600 hover:bg-teal-700"
                  onClick={() => {
                    setSelectedFramework(undefined);
                    setIsDialogOpen(true);
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Framework
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>
                    {selectedFramework ? "Edit Framework" : "Add Framework"}
                  </DialogTitle>
                  <DialogDescription>
                    {selectedFramework 
                      ? "Update the psychological framework details" 
                      : "Create a new psychological framework for assessments"
                    }
                  </DialogDescription>
                </DialogHeader>
                <FrameworkForm 
                  framework={selectedFramework}
                  onSuccess={handleFormSuccess}
                  onClose={handleFormClose}
                />
              </DialogContent>
            </Dialog>
          </div>

          {/* Frameworks Table */}
          <Card>
            <CardHeader>
              <CardTitle>All Frameworks</CardTitle>
              <CardDescription>
                Manage psychological frameworks used for SkillPulse analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              {frameworks.length === 0 ? (
                <div className="text-center py-8">
                  <Brain className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No frameworks</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Get started by creating your first psychological framework.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Framework Name</TableHead>
                      <TableHead>Key Dimensions</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {frameworks.map((framework) => (
                      <TableRow key={framework.id}>
                        <TableCell className="font-medium">{framework.name}</TableCell>
                        <TableCell className="max-w-sm">
                          <div className="flex flex-wrap gap-1">
                            {framework.keyDimensions.slice(0, 4).map((dimension, index) => (
                              <Badge key={index} variant="outline" className="text-xs">
                                {dimension}
                              </Badge>
                            ))}
                            {framework.keyDimensions.length > 4 && (
                              <Badge variant="outline" className="text-xs">
                                +{framework.keyDimensions.length - 4} more
                              </Badge>
                            )}
                          </div>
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
                              onClick={() => handleEdit(framework)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(framework.id)}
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